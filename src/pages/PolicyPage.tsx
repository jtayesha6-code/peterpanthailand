import Layout from '../components/Layout'

const policyData = {
  privacy: {
    title: 'Privacy Policy',
    intro: 'This draft describes the current travel-planning website. A DBD certificate supplied by the company identifies บริษัท ปีเตอร์แพน อินเตอร์เนชั่นแนล จำกัด (PETERPAN INTERNATIONAL CO., LTD.), registration no. 0205567027344, with its registered office at 24/85 Moo 9, Nong Prue, Bang Lamung, Chonburi, Thailand. The certificate is dated 7 December 2026; its authenticity has not been independently checked.',
    sections: [
      ['Travel assistant and uploads', 'Messages and files submitted to the multilingual travel assistant may be processed by the configured AI provider and enabled tools. The provider’s current data-processing terms and retention practices must be reviewed by the company.'],
      ['Browser storage', 'The chat interface stores conversation history in the visitor’s browser until it is cleared there. Avoid submitting sensitive personal, payment, passport, or health information to the assistant.'],
      ['Payments and invoices', 'Stripe-hosted Checkout processes payment and billing details. This website does not receive full card numbers. Limited checkout and invoice event details may be recorded in Cloudflare D1 for payment verification and reconciliation.'],
      ['Company and privacy contact', 'The company identity and registered office above are transcribed from the supplied DBD certificate. A privacy contact, data-retention schedule, and applicable disclosures still require company confirmation before commercial operation.'],
    ],
  },
  terms: {
    title: 'Terms and Conditions',
    intro: 'These draft terms describe a travel-planning website and are not a confirmed offer to sell or provide travel services.',
    sections: [
      ['Sample travel content', 'Destinations, itineraries, products, prices, and descriptions on this website are informational Sandbox examples. They do not confirm a reservation, schedule, availability, inclusions, or commercial price.'],
      ['AI-generated information', 'The travel assistant may make mistakes or provide outdated information. Verify important travel, visa, health, safety, and accessibility details with official sources and the relevant service provider.'],
      ['No live bookings', 'Stripe is configured for Test Mode and Live Mode sales are disabled. A Sandbox Checkout is not a real purchase, and this website does not currently confirm travel bookings.'],
      ['Company and licensing', 'The supplied DBD certificate records a tourism-business objective, but does not establish that the required tourism licence has been issued or is current. The certificate also notes that the company had not filed its 2569 financial statements as of its issue date. Licence status, governing law, final service terms, cancellation rules, and consumer disclosures require company review before any live offer.'],
    ],
  },
  refund: {
    title: 'Refund Policy',
    intro: 'Stripe Checkout is restricted to Sandbox/Test Mode. No live charges or travel sales are currently accepted.',
    sections: [
      ['Sandbox transactions', 'Test transactions use Stripe’s Sandbox environment. They are not real purchases, payments, travel bookings, or refundable commercial charges.'],
      ['Cancelled Checkout', 'Closing a test Checkout before payment confirmation does not create a confirmed order. The return page reports the status received from Stripe.'],
      ['Before live sales', 'The company must verify the supplied certificate, confirm current tourism-licence status, and approve and publish refund eligibility, cancellation periods, exceptions, methods, and processing timelines before enabling Live Mode.'],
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
