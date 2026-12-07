import { Route, Routes } from 'react-router-dom'
import Landing from './pages/Landing'
import PolicyPage from './pages/PolicyPage'
import Contact from './pages/Contact'
import CheckoutPage from './pages/CheckoutPage'
import CheckoutSuccessPage from './pages/CheckoutSuccessPage'
import CheckoutCancelPage from './pages/CheckoutCancelPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/success" element={<CheckoutSuccessPage title="Subscription confirmed" />} />
      <Route path="/thank-you" element={<CheckoutSuccessPage />} />
      <Route path="/cancel" element={<CheckoutCancelPage />} />
      <Route path="/privacy" element={<PolicyPage type="privacy" />} />
      <Route path="/terms" element={<PolicyPage type="terms" />} />
      <Route path="/refund" element={<PolicyPage type="refund" />} />
      <Route path="/contact" element={<Contact />} />
    </Routes>
  )
}
