import { useEffect, useState } from 'react'
import { ArrowRight, LoaderCircle } from 'lucide-react'
import Layout from '../components/Layout'

type CheckoutMode = 'subscription' | 'payment'

interface CatalogPrice {
  id: string
  currency: string
  unitAmount: number | null
  unitAmountDecimal: string | null
  recurring: { interval: string; intervalCount: number } | null
}

interface CatalogProduct {
  id: string
  name: string
  description: string | null
  prices: CatalogPrice[]
}

interface CatalogState {
  loading: boolean
  mode: 'test' | 'live' | null
  products: CatalogProduct[]
  error: string | null
}

const emptyCatalog: CatalogState = { loading: true, mode: null, products: [], error: null }

function isCatalogPrice(value: unknown): value is CatalogPrice {
  return typeof value === 'object' && value !== null &&
    'id' in value && typeof value.id === 'string' &&
    'currency' in value && typeof value.currency === 'string' &&
    'unitAmount' in value && (typeof value.unitAmount === 'number' || value.unitAmount === null) &&
    'unitAmountDecimal' in value && (typeof value.unitAmountDecimal === 'string' || value.unitAmountDecimal === null) &&
    'recurring' in value && (
      value.recurring === null ||
      typeof value.recurring === 'object' && value.recurring !== null &&
        'interval' in value.recurring && typeof value.recurring.interval === 'string' &&
        'intervalCount' in value.recurring && typeof value.recurring.intervalCount === 'number'
    )
}

function isCatalogProduct(value: unknown): value is CatalogProduct {
  return typeof value === 'object' && value !== null &&
    'id' in value && typeof value.id === 'string' &&
    'name' in value && typeof value.name === 'string' &&
    'description' in value && (typeof value.description === 'string' || value.description === null) &&
    'prices' in value && Array.isArray(value.prices) && value.prices.every(isCatalogPrice)
}

function isCatalogResponse(value: unknown): value is { mode: 'test' | 'live'; products: CatalogProduct[] } {
  return typeof value === 'object' && value !== null &&
    'mode' in value && (value.mode === 'test' || value.mode === 'live') &&
    'products' in value && Array.isArray(value.products) && value.products.every(isCatalogProduct)
}

function formatPrice(price: CatalogPrice): string {
  if (price.unitAmount === null && price.unitAmountDecimal === null) return 'Amount shown at checkout'
  const amount = Number(price.unitAmountDecimal ?? price.unitAmount)
  if (!Number.isFinite(amount)) return 'Amount shown at checkout'
  try {
    const options: Intl.NumberFormatOptions = { style: 'currency', currency: price.currency.toUpperCase() }
    const fractionDigits = new Intl.NumberFormat(undefined, options).resolvedOptions().maximumFractionDigits ?? 2
    return new Intl.NumberFormat(undefined, options).format(amount / 10 ** fractionDigits)
  } catch {
    return `${price.currency.toUpperCase()} ${amount}`
  }
}

function priceInterval(price: CatalogPrice): string | null {
  if (!price.recurring) return null
  const count = price.recurring.intervalCount
  return count === 1 ? `per ${price.recurring.interval}` : `every ${count} ${price.recurring.interval}s`
}

function PriceButton({
  price,
  mode,
  pending,
  onCheckout,
}: {
  price: CatalogPrice
  mode: CheckoutMode
  pending: boolean
  onCheckout: (priceId: string, mode: CheckoutMode) => void
}) {
  return (
    <button className="checkout-price" disabled={pending} onClick={() => onCheckout(price.id, mode)}>
      <span><strong>{formatPrice(price)}</strong>{priceInterval(price) && <small>{priceInterval(price)}</small>}</span>
      {pending ? <LoaderCircle className="checkout-spinner" size={18} /> : <ArrowRight size={18} />}
    </button>
  )
}

function ProductSection({
  mode,
  title,
  description,
  catalog,
  pendingPrice,
  onCheckout,
}: {
  mode: CheckoutMode
  title: string
  description: string
  catalog: CatalogState
  pendingPrice: string | null
  onCheckout: (priceId: string, mode: CheckoutMode) => void
}) {
  return (
    <section className="checkout-section">
      <div className="checkout-section-heading">
        <div><span className="eyebrow">{mode === 'subscription' ? '01 / RECURRING' : '02 / ONE-TIME'}</span><h2>{title}</h2></div>
        <p>{description}</p>
      </div>
      {catalog.loading && <p className="checkout-state" role="status">Loading active prices from Stripe…</p>}
      {catalog.error && <p className="checkout-state checkout-error" role="alert">{catalog.error}</p>}
      {!catalog.loading && !catalog.error && catalog.products.length === 0 && (
        <p className="checkout-state">There are no active {mode === 'subscription' ? 'subscription' : 'one-time'} prices in the Stripe catalog.</p>
      )}
      {!catalog.loading && !catalog.error && catalog.products.length > 0 && (
        <div className="checkout-product-grid">
          {catalog.products.map((product) => (
            <article className="checkout-product" key={product.id}>
              <span className="checkout-product-type">{mode === 'subscription' ? 'SUBSCRIPTION' : 'ONE-TIME PAYMENT'}</span>
              <h3>{product.name}</h3>
              {product.description && <p>{product.description}</p>}
              <div className="checkout-prices">
                {product.prices.map((price) => (
                  <PriceButton
                    key={price.id}
                    price={price}
                    mode={mode}
                    pending={pendingPrice !== null}
                    onCheckout={onCheckout}
                  />
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default function CheckoutPage() {
  const [subscriptions, setSubscriptions] = useState<CatalogState>(emptyCatalog)
  const [payments, setPayments] = useState<CatalogState>(emptyCatalog)
  const [pendingPrice, setPendingPrice] = useState<string | null>(null)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const load = async (mode: CheckoutMode, update: (state: CatalogState) => void) => {
      try {
        const response = await fetch(`/api/stripe/products?mode=${mode}`, { signal: controller.signal })
        const result: unknown = await response.json()
        if (!response.ok) {
          const message = typeof result === 'object' && result !== null && 'message' in result && typeof result.message === 'string'
            ? result.message
            : 'Stripe catalog could not be loaded.'
          throw new Error(message)
        }
        if (!isCatalogResponse(result)) {
          throw new Error('Stripe returned an invalid catalog response.')
        }
        update({ loading: false, mode: result.mode, products: result.products, error: null })
      } catch (error) {
        if (controller.signal.aborted) return
        update({
          loading: false,
          mode: null,
          products: [],
          error: error instanceof Error ? error.message : 'Stripe catalog could not be loaded.',
        })
      }
    }
    void load('subscription', setSubscriptions)
    void load('payment', setPayments)
    return () => controller.abort()
  }, [])

  const startCheckout = async (priceId: string, mode: CheckoutMode) => {
    setPendingPrice(priceId)
    setCheckoutError(null)
    try {
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceId, mode }),
      })
      const result: unknown = await response.json()
      if (!response.ok) {
        const message = typeof result === 'object' && result !== null && 'message' in result && typeof result.message === 'string'
          ? result.message
          : typeof result === 'object' && result !== null && 'error' in result && typeof result.error === 'string'
            ? result.error
            : 'Checkout could not be started.'
        throw new Error(message)
      }
      if (typeof result !== 'object' || result === null || !('checkoutUrl' in result) || typeof result.checkoutUrl !== 'string') {
        throw new Error('Stripe returned an invalid checkout URL.')
      }
      window.location.assign(result.checkoutUrl)
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : 'Checkout could not be started.')
      setPendingPrice(null)
    }
  }

  const mode = subscriptions.mode || payments.mode
  return (
    <Layout>
      <section className="checkout-page">
        <header className="checkout-intro">
          <span className="eyebrow">PETERPAN INTERNATIONAL / CHECKOUT</span>
          <h1>Choose what<br /><em>works for you.</em></h1>
          <p>Active products and prices are loaded directly from the Stripe catalog. Payments are securely completed on Stripe-hosted Checkout.</p>
          {mode && <span className={`checkout-mode ${mode}`}>{mode === 'test' ? 'TEST MODE — no live charges' : 'LIVE MODE'}</span>}
        </header>
        {checkoutError && <p className="checkout-state checkout-error" role="alert">{checkoutError}</p>}
        <ProductSection
          mode="subscription"
          title="Subscriptions"
          description="Choose an active recurring plan from the catalog."
          catalog={subscriptions}
          pendingPrice={pendingPrice}
          onCheckout={startCheckout}
        />
        <ProductSection
          mode="payment"
          title="One-time payments"
          description="Select an active one-time product from the catalog."
          catalog={payments}
          pendingPrice={pendingPrice}
          onCheckout={startCheckout}
        />
      </section>
    </Layout>
  )
}
