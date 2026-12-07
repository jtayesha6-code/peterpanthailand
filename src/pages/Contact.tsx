import { Mail, MapPin } from 'lucide-react'
import Layout from '../components/Layout'

export default function Contact() {
  return (
    <Layout>
      <section className="contact-page">
        <div>
          <span className="eyebrow">CONTACT / PETERPAN INTERNATIONAL</span>
          <h1>Plan a <em>Thailand trip.</em></h1>
          <p>Share your group size, dates, destinations, and interests. Company contact details require owner confirmation before publishing.</p>
        </div>
        <form className="contact-form" onSubmit={(event) => event.preventDefault()}>
          <label>Name<input name="name" required placeholder="Your name"/></label>
          <label>Email<input name="email" type="email" required placeholder="you@example.com"/></label>
          <label>Travel request<textarea name="message" required rows={6} placeholder="Tell us about your group and travel ideas."/></label>
          <button className="button primary" type="submit">Prepare travel request</button>
          <small>This prototype does not deliver messages or create bookings.</small>
        </form>
        <aside className="contact-details">
          <div><Mail/><span><small>TRAVEL INQUIRIES</small><strong>Contact details require confirmation</strong></span></div>
          <div><MapPin/><span><small>BUSINESS LOCATION</small><strong>Requires verification</strong></span></div>
        </aside>
      </section>
    </Layout>
  )
}
