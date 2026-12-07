import Layout from '../components/Layout'

const policyData = {
  privacy: {
    title: 'Privacy Policy',
    intro: 'This draft describes the current travel-planning website. The company’s legal particulars, contact details, data-retention periods, and provider terms must be confirmed before commercial operation.',
    sections: [
      ['Travel assistant and uploads', 'Messages and files submitted to the multilingual travel assistant may be processed by the configured AI provider and enabled tools. The provider’s current data-processing terms and retention practices must be reviewed by the company.'],
      ['Browser storage', 'The chat interface stores conversation history in the visitor’s browser until it is cleared there. Avoid submitting sensitive personal, payment, passport, or health information to the assistant.'],
      ['Payments and invoices', 'Stripe-hosted Checkout processes payment and billing details. This website does not receive full card numbers. Limited checkout and invoice event details may be recorded in Cloudflare D1 for payment verification and reconciliation.'],
      ['Company and privacy contact', 'The data controller’s complete legal identity, address, privacy contact, retention schedule, and applicable disclosures have not been independently verified and must be confirmed before live sales.'],
    ],
  },
  terms: {
    title: 'Terms and Conditions',
    intro: 'These draft terms describe a travel-planning website and are not a confirmed offer to sell or provide travel services.',
    sections: [
      ['Sample travel content', 'Destinations, itineraries, products, prices, and descriptions on this website are informational Sandbox examples. They do not confirm a reservation, schedule, availability, inclusions, or commercial price.'],
      ['AI-generated information', 'The travel assistant may make mistakes or provide outdated information. Verify important travel, visa, health, safety, and accessibility details with official sources and the relevant service provider.'],
      ['No live bookings', 'Stripe is configured for Test Mode and Live Mode sales are disabled. A Sandbox Checkout is not a real purchase, and this website does not currently confirm travel bookings.'],
      ['Company and licensing', 'The company’s legal particulars and required tourism licensing have not been verified. Governing law, final service terms, cancellation rules, and consumer disclosures require company review before any live offer.'],
    ],
  },
  refund: {
    title: 'Refund Policy',
    intro: 'Stripe Checkout is restricted to Sandbox/Test Mode. No live charges or travel sales are currently accepted.',
    sections: [
      ['Sandbox transactions', 'Test transactions use Stripe’s Sandbox environment. They are not real purchases, payments, travel bookings, or refundable commercial charges.'],
      ['Cancelled Checkout', 'Closing a test Checkout before payment confirmation does not create a confirmed order. The return page reports the status received from Stripe.'],
      ['Before live sales', 'The company must verify its legal particulars and tourism licensing, then approve and publish refund eligibility, cancellation periods, exceptions, methods, and processing timelines before enabling Live Mode.'],
    ],
  },
} as const

export default function PolicyPage({ type }: { type: 'privacy' | 'terms' | 'refund' }) {
  const policy = policyData[type]
  return (
    <Layout>
      <section className="policy-page">
        <span className="eyebrow">LEGAL / PETERPAN INTERNATIONAL</span>
        <h1>{policy.title}</h1>
        <p className="policy-intro">{policy.intro}</p>
        <div className="policy-sections">
          {policy.sections.map(([title, text], index) => (
            <article key={title}><span>0{index + 1}</span><div><h2>{title}</h2><p>{text}</p></div></article>
          ))}
        </div>
      </section>
    </Layout>
  )
}
