import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, LoaderCircle } from 'lucide-react'
import Layout from '../components/Layout'

interface VerifiedSession {
  verified: boolean
  mode: 'payment'
  status: string | null
  paymentStatus: string
  amountTotal: number | null
  currency: string | null
  invoiceUrl: string | null
  items: Array<{ description: string | null; quantity: number | null; amountTotal: number | null }>
}

function isVerifiedSession(value: unknown): value is VerifiedSession {
  if (typeof value !== 'object' || value === null || !('items' in value) || !Array.isArray(value.items)) return false
  return 'verified' in value && typeof value.verified === 'boolean' &&
    'mode' in value && value.mode === 'payment' &&
    'status' in value && (typeof value.status === 'string' || value.status === null) &&
    'paymentStatus' in value && typeof value.paymentStatus === 'string' &&
    'amountTotal' in value && (typeof value.amountTotal === 'number' || value.amountTotal === null) &&
    'currency' in value && (typeof value.currency === 'string' || value.currency === null) &&
    'invoiceUrl' in value && (value.invoiceUrl === null || typeof value.invoiceUrl === 'string' && value.invoiceUrl.startsWith('https://invoice.stripe.com/')) &&
    value.items.every((item) =>
      typeof item === 'object' && item !== null &&
      'description' in item && (typeof item.description === 'string' || item.description === null) &&
      'quantity' in item && (typeof item.quantity === 'number' || item.quantity === null) &&
      'amountTotal' in item && (typeof item.amountTotal === 'number' || item.amountTotal === null),
    )
}

function formatTotal(amount: number | null, currency: string | null): string | null {
  if (amount === null || currency === null) return null
  try {
    const options: Intl.NumberFormatOptions = { style: 'currency', currency: currency.toUpperCase() }
    const digits = new Intl.NumberFormat(undefined, options).resolvedOptions().maximumFractionDigits ?? 2
    return new Intl.NumberFormat(undefined, options).format(amount / 10 ** digits)
  } catch {
    return null
  }
}

export default function CheckoutSuccessPage({ title = 'Thank you' }: { title?: string }) {
  const [searchParams] = useSearchParams()
  const sessionId = searchParams.get('session_id')
  const [session, setSession] = useState<VerifiedSession | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    setSession(null)
    setError(null)
    if (!sessionId) {
      setError('A checkout session could not be verified. If you completed a payment, contact us for help.')
      return () => controller.abort()
    }
    const verify = async () => {
      try {
        const response = await fetch(`/api/stripe/session?session_id=${encodeURIComponent(sessionId)}`, { signal: controller.signal })
        const result: unknown = await response.json()
        if (!response.ok) throw new Error('The checkout session could not be verified.')
        if (!isVerifiedSession(result)) {
          throw new Error('Stripe returned an invalid session status.')
        }
        if (!result.verified) {
          throw new Error('The payment is not confirmed yet. Please wait a moment and refresh this page.')
        }
        setSession(result)
      } catch (verifyError) {
        if (!controller.signal.aborted) {
          setError(verifyError instanceof Error ? verifyError.message : 'The checkout session could not be verified.')
        }
      }
    }
    void verify()
    return () => controller.abort()
  }, [sessionId])

  return (
    <Layout>
      <section className="checkout-result">
        {session ? (
          <>
            <span className="checkout-result-icon"><Check size={30} /></span>
            <span className="eyebrow">CHECKOUT VERIFIED</span>
            <h1>{title}</h1>
            <p>Your one-time payment has been confirmed by Stripe.</p>
            {formatTotal(session.amountTotal, session.currency) && <p>Total: {formatTotal(session.amountTotal, session.currency)}</p>}
            <ul>{session.items.map((item, index) => <li key={`${item.description}-${index}`}>{item.description || 'Purchased item'}{item.quantity && item.quantity > 1 ? ` × ${item.quantity}` : ''}</li>)}</ul>
            {session.invoiceUrl && <a className="button secondary" href={session.invoiceUrl} target="_blank" rel="noreferrer">View your Stripe invoice</a>}
          </>
        ) : error ? (
          <>
            <span className="eyebrow">CHECKOUT STATUS</span>
            <h1>We could not confirm this session.</h1>
            <p role="alert">{error}</p>
          </>
        ) : (
          <>
            <LoaderCircle className="checkout-spinner" size={30} />
            <span className="eyebrow">VERIFYING WITH STRIPE</span>
            <h1>Please wait.</h1>
            <p>We are checking the Checkout status before confirming your payment.</p>
          </>
        )}
        <div className="checkout-result-actions">
          <Link className="button primary" to="/">Return home</Link>
          <Link className="button secondary" to="/contact">Contact us</Link>
        </div>
      </section>
    </Layout>
  )
}
