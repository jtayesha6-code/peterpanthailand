import { getStripeConfig, stripeErrorResponse, stripeRequest, type StripeEnv } from './_shared'

interface StripeCheckoutSession {
  id: string
  livemode: boolean
  mode: 'payment' | 'subscription' | 'setup'
  status: 'open' | 'complete' | 'expired' | null
  payment_status: 'paid' | 'unpaid' | 'no_payment_required'
  amount_total: number | null
  currency: string | null
  invoice?: string | { hosted_invoice_url?: string | null } | null
  line_items?: {
    data: Array<{
      description: string | null
      quantity: number | null
      amount_total: number | null
    }>
  }
}

export const onRequestGet: PagesFunction<StripeEnv> = async ({ request, env }) => {
  const sessionId = new URL(request.url).searchParams.get('session_id')
  if (!sessionId || !/^cs_(?:test|live)_[A-Za-z0-9]+$/.test(sessionId)) {
    return Response.json({ error: 'A valid checkout session ID is required' }, { status: 400 })
  }

  try {
    const config = getStripeConfig(env)
    const params = new URLSearchParams()
    params.append('expand[]', 'line_items')
    params.append('expand[]', 'invoice')
    const session = await stripeRequest<StripeCheckoutSession>(
      config,
      `/v1/checkout/sessions/${encodeURIComponent(sessionId)}?${params}`,
    )
    if (session.livemode !== (config.mode === 'live')) {
      return Response.json({ error: 'The session does not match the configured Stripe mode' }, { status: 404 })
    }

    return Response.json({
      verified: session.mode === 'payment' && session.status === 'complete' && session.payment_status === 'paid',
      mode: session.mode,
      status: session.status,
      paymentStatus: session.payment_status,
      amountTotal: session.amount_total,
      currency: session.currency,
      invoiceUrl: typeof session.invoice === 'object' && session.invoice !== null &&
        typeof session.invoice.hosted_invoice_url === 'string'
        ? session.invoice.hosted_invoice_url
        : null,
      items: session.line_items?.data.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        amountTotal: item.amount_total,
      })) || [],
    })
  } catch (error) {
    return stripeErrorResponse(error)
  }
}
