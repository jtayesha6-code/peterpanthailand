import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import Layout from '../components/Layout'

export default function CheckoutCancelPage() {
  const [searchParams] = useSearchParams()
  const mode = searchParams.get('mode')
  const checkoutType = mode === 'subscription' ? 'subscription' : mode === 'payment' ? 'payment' : 'checkout'

  return (
    <Layout>
      <section className="checkout-result">
        <span className="eyebrow">CHECKOUT CANCELLED</span>
        <h1>No payment was confirmed.</h1>
        <p>Your {checkoutType} Checkout was closed before Stripe confirmed a completed payment. You can return to the catalog whenever you are ready.</p>
        <div className="checkout-result-actions">
          <Link className="button primary" to="/checkout"><ArrowLeft size={17} /> Back to checkout</Link>
          <Link className="button secondary" to="/">Return home</Link>
        </div>
      </section>
    </Layout>
  )
}
