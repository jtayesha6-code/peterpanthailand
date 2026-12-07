import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import Layout from '../components/Layout'

export default function CheckoutCancelPage() {
  return (
    <Layout>
      <section className="checkout-result">
        <span className="eyebrow">CHECKOUT CANCELLED</span>
        <h1>No payment was confirmed.</h1>
        <p>Stripe Checkout was closed before a one-time payment was confirmed. You can return to the sample catalog whenever you are ready.</p>
        <div className="checkout-result-actions">
          <Link className="button primary" to="/checkout"><ArrowLeft size={17} /> Back to checkout</Link>
          <Link className="button secondary" to="/">Return home</Link>
        </div>
      </section>
    </Layout>
  )
}
