export interface StripeEnv {
  STRIPE_SECRET_KEY?: string
  STRIPE_PUBLISHABLE_KEY?: string
  STRIPE_WEBHOOK_SECRET?: string
  STRIPE_MODE?: string
  STRIPE_LIVE_SALES_ENABLED?: string
  DB?: StripeDatabase
}

export interface StripeDatabase {
  prepare(query: string): StripePreparedStatement
  batch(statements: StripePreparedStatement[]): Promise<StripeDatabaseResult[]>
}

export interface StripePreparedStatement {
  bind(...values: (string | number | null)[]): StripePreparedStatement
}

export interface StripeDatabaseResult {
  success: boolean
  meta?: { changes?: number }
}

export interface StripeConfig {
  secretKey: string
  mode: 'test' | 'live'
}

export class StripeConfigError extends Error {}

export class StripeApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message)
  }
}

export function getStripeConfig(env: StripeEnv): StripeConfig {
  const secretKey = env.STRIPE_SECRET_KEY?.trim()
  const mode = env.STRIPE_MODE
  if (!secretKey || (mode !== 'test' && mode !== 'live')) {
    throw new StripeConfigError('Stripe credentials and STRIPE_MODE are not configured.')
  }

  const keyMode = /^(?:sk|rk)_(test|live)_/.exec(secretKey)?.[1]
  if (keyMode !== mode) {
    throw new StripeConfigError('The Stripe key does not match STRIPE_MODE.')
  }
  if (mode === 'live' && env.STRIPE_LIVE_SALES_ENABLED !== 'true') {
    throw new StripeConfigError('Live Stripe sales are disabled until the company and tourism licensing details are verified.')
  }

  return { secretKey, mode }
}

export async function stripeRequest<T>(
  config: StripeConfig,
  path: string,
  init: { method?: string; body?: URLSearchParams } = {},
): Promise<T> {
  const headers = new Headers({
    Authorization: `Bearer ${config.secretKey}`,
    'Stripe-Version': '2026-11-18.endive',
  })
  if (init.body) headers.set('Content-Type', 'application/x-www-form-urlencoded')

  const response = await fetch(`https://api.stripe.com${path}`, {
    method: init.method || 'GET',
    headers,
    body: init.body,
  })

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new StripeApiError(response.status, 'Stripe returned an invalid response.')
  }

  if (!response.ok) {
    const message = isRecord(payload) && isRecord(payload.error) && typeof payload.error.message === 'string'
      ? payload.error.message
      : 'Stripe could not complete the request.'
    throw new StripeApiError(response.status, message)
  }

  return payload as T
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function stripeErrorResponse(error: unknown): Response {
  if (error instanceof StripeConfigError) {
    return Response.json({ error: 'Stripe is not configured', message: error.message }, { status: 503 })
  }
  if (error instanceof StripeApiError) {
    return Response.json(
      { error: 'Stripe request failed', message: `Stripe returned HTTP ${error.status}: ${error.message.slice(0, 180)}` },
      { status: 502 },
    )
  }
  return Response.json(
    { error: 'Stripe request failed', message: 'The checkout service could not complete the request.' },
    { status: 502 },
  )
}
