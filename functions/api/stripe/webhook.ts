import { getStripeConfig, isRecord, type StripeDatabase, type StripeDatabaseResult, type StripeEnv, type StripePreparedStatement } from './_shared'

const handledEvents = new Set([
  'checkout.session.completed',
  'checkout.session.async_payment_succeeded',
  'checkout.session.async_payment_failed',
  'invoice.paid',
  'invoice.payment_succeeded',
  'invoice.payment_failed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'payment_intent.succeeded',
  'setup_intent.succeeded',
])

interface StripeEvent {
  id: string
  type: string
  created: number
  livemode: boolean
  data: { object: Record<string, unknown> }
}

function isValidSignature(payload: string, header: string, secret: string): Promise<boolean> {
  const parts = header.split(',').map((part) => part.trim().split('=', 2))
  const timestamp = parts.find(([key]) => key === 't')?.[1]
  const signatures = parts.filter(([key]) => key === 'v1').map(([, value]) => value)
  if (!timestamp || !/^\d+$/.test(timestamp) || signatures.length === 0) return Promise.resolve(false)

  const seconds = Number(timestamp)
  if (!Number.isSafeInteger(seconds) || Math.abs(Date.now() / 1000 - seconds) > 300) return Promise.resolve(false)

  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  ).then(async (key) => {
    const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${timestamp}.${payload}`))
    const expected = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
    return signatures.some((signature) => {
      if (!/^[a-f0-9]{64}$/i.test(signature)) return false
        const normalized = signature.toLowerCase()
      let difference = expected.length ^ signature.length
      for (let index = 0; index < expected.length; index += 1) {
          difference |= expected.charCodeAt(index) ^ (normalized.charCodeAt(index) || 0)
      }
      return difference === 0
    })
  })
}

function text(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function integer(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) ? value : null
}

function objectId(object: Record<string, unknown>): string | null {
  return text(object.id)
}

function isStripeEvent(value: unknown): value is StripeEvent {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    /^evt_[A-Za-z0-9]+$/.test(value.id) &&
    typeof value.type === 'string' &&
    typeof value.created === 'number' &&
    Number.isSafeInteger(value.created) &&
    typeof value.livemode === 'boolean' &&
    isRecord(value.data) &&
    isRecord(value.data.object)
}

function checkoutPayment(event: StripeEvent, db: StripeDatabase): StripePreparedStatement[] {
  const session = event.data.object
  const id = objectId(session)
  const mode = text(session.mode)
  if (!id || (mode !== 'payment' && mode !== 'subscription')) return []
  const status = event.type === 'checkout.session.async_payment_succeeded'
    ? 'paid'
    : event.type === 'checkout.session.async_payment_failed'
      ? 'payment_failed'
      : text(session.payment_status) || 'unknown'
  return [
    dbStatement(
      db,
      `INSERT INTO stripe_payments (id, mode, status, amount, currency, customer_id, latest_event_created)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         status = excluded.status,
         amount = excluded.amount,
         currency = excluded.currency,
         customer_id = excluded.customer_id,
         latest_event_created = excluded.latest_event_created
       WHERE excluded.latest_event_created >= stripe_payments.latest_event_created`,
      id,
      mode,
      status,
      integer(session.amount_total),
      text(session.currency),
      text(session.customer),
      event.created,
    ),
  ]
}

function invoicePayment(event: StripeEvent, db: StripeDatabase): StripePreparedStatement[] {
  const invoice = event.data.object
  const id = objectId(invoice)
  if (!id) return []
  const paid = event.type !== 'invoice.payment_failed'
  const status = paid ? 'paid' : 'payment_failed'
  const amount = paid ? integer(invoice.amount_paid) : integer(invoice.amount_due)
  return [
    dbStatement(
      db,
      `INSERT INTO stripe_payments (id, mode, status, amount, currency, customer_id, latest_event_created)
       VALUES (?, 'subscription', ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         status = excluded.status,
         amount = excluded.amount,
         currency = excluded.currency,
         customer_id = excluded.customer_id,
         latest_event_created = excluded.latest_event_created
       WHERE excluded.latest_event_created >= stripe_payments.latest_event_created`,
      id,
      status,
      amount,
      text(invoice.currency),
      text(invoice.customer),
      event.created,
    ),
  ]
}

function subscription(event: StripeEvent, db: StripeDatabase): StripePreparedStatement[] {
  const value = event.data.object
  const id = objectId(value)
  const status = text(value.status)
  if (!id || !status) return []

  const items = isRecord(value.items) && Array.isArray(value.items.data) ? value.items.data : []
  const firstItem = items.find(isRecord)
  const price = firstItem && isRecord(firstItem.price) ? text(firstItem.price.id) : null
  return [
    dbStatement(
      db,
      `INSERT INTO stripe_subscriptions (id, customer_id, status, price_id, current_period_end, cancel_at_period_end, latest_event_created)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         customer_id = excluded.customer_id,
         status = excluded.status,
         price_id = excluded.price_id,
         current_period_end = excluded.current_period_end,
         cancel_at_period_end = excluded.cancel_at_period_end,
         latest_event_created = excluded.latest_event_created
       WHERE excluded.latest_event_created >= stripe_subscriptions.latest_event_created`,
      id,
      text(value.customer),
      status,
      price,
      integer(value.current_period_end),
      value.cancel_at_period_end === true ? 1 : 0,
      event.created,
    ),
  ]
}

function dbStatement(db: StripeDatabase, query: string, ...values: (string | number | null)[]): StripePreparedStatement {
  return db.prepare(query).bind(...values)
}

export const onRequestPost: PagesFunction<StripeEnv> = async ({ request, env }) => {
  const secret = env.STRIPE_WEBHOOK_SECRET?.trim()
  if (!secret || !env.DB) {
    return Response.json({ error: 'Stripe webhook is not configured' }, { status: 503 })
  }
  let config
  try {
    config = getStripeConfig(env)
  } catch {
    return Response.json({ error: 'Stripe webhook is not configured' }, { status: 503 })
  }

  if (secret.startsWith('REPLACE_WITH')) {
    return Response.json({ error: 'Stripe webhook is not configured' }, { status: 503 })
  }
  const signature = request.headers.get('Stripe-Signature')
  if (!signature) return Response.json({ error: 'Missing Stripe signature' }, { status: 400 })

  const payload = await request.text()
  if (payload.length > 1_000_000) {
    return Response.json({ error: 'Webhook payload is too large' }, { status: 413 })
  }
  if (!await isValidSignature(payload, signature, secret)) {
    return Response.json({ error: 'Invalid Stripe signature' }, { status: 400 })
  }

  let event: unknown
  try {
    event = JSON.parse(payload)
  } catch {
    return Response.json({ error: 'Invalid webhook JSON' }, { status: 400 })
  }
  if (!isStripeEvent(event)) {
    return Response.json({ error: 'Invalid Stripe event format' }, { status: 400 })
  }
  if (event.livemode !== (config.mode === 'live')) {
    return Response.json({ error: 'Stripe event mode does not match configuration' }, { status: 400 })
  }

  if (!handledEvents.has(event.type)) {
    return Response.json({ received: true, ignored: true })
  }

  const object = event.data.object
  const identifier = objectId(object)
  const statements: StripePreparedStatement[] = [
    env.DB.prepare(
      `INSERT INTO stripe_events (event_id, event_type, created_at, object_id, mode, received_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(event_id) DO NOTHING`,
    ).bind(
      event.id,
      event.type,
      event.created,
      identifier,
      config.mode,
      Math.floor(Date.now() / 1000),
    ),
  ]

  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded' || event.type === 'checkout.session.async_payment_failed') {
    statements.push(...checkoutPayment(event, env.DB))
  }
  if (event.type === 'invoice.paid' || event.type === 'invoice.payment_succeeded' || event.type === 'invoice.payment_failed') {
    statements.push(...invoicePayment(event, env.DB))
  }
  if (event.type.startsWith('customer.subscription.')) statements.push(...subscription(event, env.DB))

  try {
    const results = await env.DB.batch(statements)
    if (results.some((result: StripeDatabaseResult) => !result.success)) {
      return Response.json({ error: 'Unable to record Stripe event' }, { status: 500 })
    }
    return Response.json({ received: true })
  } catch {
    return Response.json({ error: 'Unable to record Stripe event' }, { status: 500 })
  }
}
