import { Mail, MapPin } from 'lucide-react'
import Layout from '../components/Layout'

export default function Contact() {
  return (
    <Layout>
      <section className="contact-page">
        <div>
          <span className="eyebrow">CONTACT / PETERPAN INTERNATIONAL</span>
          <h1>Start a <em>conversation.</em></h1>
          <p>Use the form to prepare a message. The company address and direct contact email require owner confirmation before publishing.</p>
        </div>
        <form className="contact-form" onSubmit={(event) => event.preventDefault()}>
          <label>Name<input name="name" required placeholder="Your name"/></label>
          <label>Email<input name="email" type="email" required placeholder="you@example.com"/></label>
          <label>Message<textarea name="message" required rows={6} placeholder="How can we help?"/></label>
          <button className="button primary" type="submit">Prepare message</button>
          <small>Contact delivery is not configured yet.</small>
        </form>
        <aside className="contact-details">
          <div><Mail/><span><small>EMAIL</small><strong>Requires confirmation</strong></span></div>
          <div><MapPin/><span><small>LOCATION</small><strong>Thailand · Address requires confirmation</strong></span></div>
        </aside>
      </section>
    </Layout>
  )
}
