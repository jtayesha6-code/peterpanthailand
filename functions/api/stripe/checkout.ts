import { getStripeConfig, isRecord, stripeErrorResponse, stripeRequest, type StripeEnv } from './_shared'

interface StripeProduct {
  id: string
  active: boolean
}

interface StripePrice {
  id: string
  active: boolean
  livemode: boolean
  type: 'recurring' | 'one_time'
  product: unknown
}

interface StripeCheckoutSession {
  id: string
  url?: string | null
  livemode: boolean
}

function isStripeProduct(value: unknown): value is StripeProduct {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.active === 'boolean'
}

export const onRequestPost: PagesFunction<StripeEnv> = async ({ request, env }) => {
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return Response.json({ error: 'Content-Type must be application/json' }, { status: 415 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON request' }, { status: 400 })
  }
  if (!isRecord(body) || typeof body.priceId !== 'string') {
    return Response.json({ error: 'A price ID is required' }, { status: 400 })
  }

  const priceId = body.priceId
  if (!/^price_[A-Za-z0-9]+$/.test(priceId)) {
    return Response.json({ error: 'Invalid price ID' }, { status: 400 })
  }

  try {
    const config = getStripeConfig(env)
    const price = await stripeRequest<StripePrice>(
      config,
      `/v1/prices/${encodeURIComponent(priceId)}?expand%5B%5D=product`,
    )
    if (!price.active || price.livemode !== (config.mode === 'live') || !isStripeProduct(price.product)) {
      return Response.json({ error: 'The selected price is not available' }, { status: 400 })
    }

    const product = price.product
    if (!product.active || price.type !== 'one_time') {
      return Response.json({ error: 'The selected price is not an active one-time price' }, { status: 400 })
    }

    const origin = new URL(request.url).origin
    const bodyParams = new URLSearchParams({
      mode: 'payment',
      ui_mode: 'hosted_page',
      success_url: `${origin}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/cancel`,
      'line_items[0][price]': price.id,
      'line_items[0][quantity]': '1',
      billing_address_collection: 'auto',
      allow_promotion_codes: 'false',
      submit_type: 'auto',
      'invoice_creation[enabled]': 'true',
      integration_identifier: 'hosted_web_0002',
      origin_context: 'web',
    })

    const session = await stripeRequest<StripeCheckoutSession>(config, '/v1/checkout/sessions', {
      method: 'POST',
      body: bodyParams,
    })
    if (session.livemode !== (config.mode === 'live') || typeof session.url !== 'string' || !session.url.startsWith('https://checkout.stripe.com/')) {
      return Response.json({ error: 'Stripe returned an invalid checkout session' }, { status: 502 })
    }

    return Response.json({ checkoutUrl: session.url })
  } catch (error) {
    return stripeErrorResponse(error)
  }
}
