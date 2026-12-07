import { useEffect, useState } from 'react'
import { ArrowRight, LoaderCircle } from 'lucide-react'
import Layout from '../components/Layout'

interface CatalogPrice {
  id: string
  currency: string
  unitAmount: number | null
  unitAmountDecimal: string | null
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
    'unitAmountDecimal' in value && (typeof value.unitAmountDecimal === 'string' || value.unitAmountDecimal === null)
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

function PriceButton({
  price,
  pending,
  onCheckout,
}: {
  price: CatalogPrice
  pending: boolean
  onCheckout: (priceId: string) => void
}) {
  return (
    <button className="checkout-price" disabled={pending} onClick={() => onCheckout(price.id)}>
      <span><strong>{formatPrice(price)}</strong><small>One-time payment · invoice created by Stripe</small></span>
      {pending ? <LoaderCircle className="checkout-spinner" size={18} /> : <ArrowRight size={18} />}
    </button>
  )
}

function ProductSection({
  catalog,
  pendingPrice,
  onCheckout,
}: {
  catalog: CatalogState
  pendingPrice: string | null
  onCheckout: (priceId: string) => void
}) {
  return (
    <section className="checkout-section">
      <div className="checkout-section-heading">
        <div><span className="eyebrow">01 / ONE-TIME TRAVEL SERVICES</span><h2>Sample catalog</h2></div>
        <p>Active one-time products and prices are loaded from the Stripe Sandbox. Payments are completed through Stripe-hosted Checkout with invoice creation enabled.</p>
      </div>
      {catalog.loading && <p className="checkout-state" role="status">Loading active prices from Stripe…</p>}
      {catalog.error && <p className="checkout-state checkout-error" role="alert">{catalog.error}</p>}
      {!catalog.loading && !catalog.error && catalog.products.length === 0 && (
        <p className="checkout-state">There are no active one-time products in the Stripe Sandbox catalog yet.</p>
      )}
      {!catalog.loading && !catalog.error && catalog.products.length > 0 && (
        <div className="checkout-product-grid">
          {catalog.products.map((product) => (
            <article className="checkout-product" key={product.id}>
              <span className="checkout-product-type">SAMPLE · SANDBOX ONLY</span>
              <h3>{product.name}</h3>
              {product.description && <p>{product.description}</p>}
              <div className="checkout-prices">
                {product.prices.map((price) => (
                  <PriceButton
                    key={price.id}
                    price={price}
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
  const [catalog, setCatalog] = useState<CatalogState>(emptyCatalog)
  const [pendingPrice, setPendingPrice] = useState<string | null>(null)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const load = async () => {
      try {
        const response = await fetch('/api/stripe/products', { signal: controller.signal })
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
        setCatalog({ loading: false, mode: result.mode, products: result.products, error: null })
      } catch (error) {
        if (controller.signal.aborted) return
        setCatalog({
          loading: false,
          mode: null,
          products: [],
          error: error instanceof Error ? error.message : 'Stripe catalog could not be loaded.',
        })
      }
    }
    void load()
    return () => controller.abort()
  }, [])

  const startCheckout = async (priceId: string) => {
    setPendingPrice(priceId)
    setCheckoutError(null)
    try {
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceId }),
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

  return (
    <Layout>
      <section className="checkout-page">
        <header className="checkout-intro">
          <span className="eyebrow">PETERPAN INTERNATIONAL / CHECKOUT</span>
          <h1>Explore sample<br /><em>travel options.</em></h1>
          <p>Sample products and prices are read from the active one-time Stripe catalog. Payments and invoices use Stripe-hosted Checkout. No live bookings or sales are available.</p>
          {catalog.mode && <span className={`checkout-mode ${catalog.mode}`}>{catalog.mode === 'test' ? 'SANDBOX TEST MODE — no live charges' : 'LIVE MODE DISABLED'}</span>}
        </header>
        {checkoutError && <p className="checkout-state checkout-error" role="alert">{checkoutError}</p>}
        <ProductSection catalog={catalog} pendingPrice={pendingPrice} onCheckout={startCheckout} />
        <p className="demo-label">Products and prices are Sandbox examples only. The supplied DBD certificate does not verify a current tourism licence; Live Mode sales remain disabled until licence status is confirmed.</p>
      </section>
    </Layout>
  )
}
