import { getStripeConfig, isRecord, stripeErrorResponse, stripeRequest, type StripeEnv } from './_shared'

interface StripeProduct {
  id: string
  name: string
  description?: string | null
  active: boolean
}

interface StripePrice {
  id: string
  active: boolean
  livemode: boolean
  type: 'recurring' | 'one_time'
  currency: string
  unit_amount: number | null
  unit_amount_decimal: string | null
  product: unknown
  recurring?: { interval: string; interval_count: number } | null
}

interface PriceList {
  data: StripePrice[]
  has_more: boolean
}

interface CatalogProduct {
  id: string
  name: string
  description: string | null
  prices: Array<{
    id: string
    currency: string
    unitAmount: number | null
    unitAmountDecimal: string | null
    recurring: { interval: string; intervalCount: number } | null
  }>
}

function isStripeProduct(value: unknown): value is StripeProduct {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.active === 'boolean' &&
    (value.description === undefined || value.description === null || typeof value.description === 'string')
}

export const onRequestGet: PagesFunction<StripeEnv> = async ({ request, env }) => {
  const mode = new URL(request.url).searchParams.get('mode')
  if (mode !== 'subscription' && mode !== 'payment') {
    return Response.json({ error: 'Invalid checkout mode' }, { status: 400 })
  }

  try {
    const config = getStripeConfig(env)
    const products = new Map<string, CatalogProduct>()
    let cursor: string | undefined
    let pages = 0

    do {
      const params = new URLSearchParams({
        active: 'true',
        limit: '100',
        type: mode === 'subscription' ? 'recurring' : 'one_time',
      })
      params.append('expand[]', 'data.product')
      if (cursor) params.set('starting_after', cursor)

      const page = await stripeRequest<PriceList>(config, `/v1/prices?${params}`)
      for (const price of page.data) {
        if (price.livemode !== (config.mode === 'live')) {
          throw new Error('Stripe returned a price from a different mode.')
        }
        if (!price.active) continue
        if (mode === 'subscription' && price.type !== 'recurring') continue
        if (mode === 'payment' && price.type !== 'one_time') continue
        if (!isStripeProduct(price.product)) {
          throw new Error('Stripe did not return the expanded product details.')
        }

        const product = price.product
        if (!product.active) continue

        let entry = products.get(product.id)
        if (!entry) {
          entry = {
            id: product.id,
            name: product.name,
            description: product.description || null,
            prices: [],
          }
          products.set(product.id, entry)
        }
        entry.prices.push({
          id: price.id,
          currency: price.currency,
          unitAmount: price.unit_amount,
          unitAmountDecimal: price.unit_amount_decimal,
          recurring: price.recurring
            ? { interval: price.recurring.interval, intervalCount: price.recurring.interval_count }
            : null,
        })
      }

      pages += 1
      if (pages >= 100 && page.has_more) {
        return Response.json({ error: 'Catalog too large', message: 'The active price catalog exceeds the supported page limit.' }, { status: 502 })
      }
      cursor = page.has_more ? page.data[page.data.length - 1]?.id : undefined
      if (page.has_more && !cursor) {
        return Response.json({ error: 'Catalog pagination failed' }, { status: 502 })
      }
    } while (cursor)

    return Response.json(
      { mode: config.mode, products: [...products.values()] },
      { headers: { 'Cache-Control': 'public, max-age=60' } },
    )
  } catch (error) {
    return stripeErrorResponse(error)
  }
}
