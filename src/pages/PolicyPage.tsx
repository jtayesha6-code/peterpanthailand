import Layout from '../components/Layout'

const policyData = {
  privacy: {
    title: 'Privacy Policy',
    intro: 'This policy describes how this website is expected to handle information. Operational details should be confirmed before public commercial use.',
    sections: [
      ['Information collected', 'The website may process messages sent to the AI endpoint and limited technical information required to operate and secure the service. Conversation text is also stored locally in the browser until the user clears it.'],
      ['AI processing', 'When xAI integration is activated, message content may be sent to the configured provider for response generation. The provider, retention period, and data-processing terms must be verified and disclosed.'],
      ['Browser storage', 'Local chat history is kept in browser local storage. No business or advertising purpose is established until the owner defines it.'],
      ['Policy confirmation', 'Confirm the approved privacy notice, data controller details, retention periods, analytics tools, and legal representative before commercial operation.'],
    ],
  },
  terms: {
    title: 'Terms and Conditions',
    intro: 'These terms require review and approval before commercial use.',
    sections: [
      ['Permitted use', 'Users may use the website for lawful informational, educational, writing, coding, and general assistance purposes.'],
      ['AI-generated information', 'AI responses may contain errors and should be independently verified. AI output must not be treated as legal, financial, medical, or other professional advice.'],
      ['Acceptable use', 'Do not use the service to create unlawful, harmful, deceptive, infringing, or abusive content or to attempt unauthorized system access.'],
      ['Commercial terms', 'Confirm governing law, warranty disclaimers, liability limits, service availability, dispute procedures, and account or payment terms before launch.'],
    ],
  },
  refund: {
    title: 'Refund Policy',
    intro: 'No paid digital products or refund terms are currently published.',
    sections: [
      ['Current status', 'This website does not currently advertise paid subscriptions, purchases, or a checkout process.'],
      ['Confirmation required', 'Before accepting payments, the company must approve refund eligibility, refund period, exceptions, cancellation rules, refund methods, and processing timelines.'],
      ['Purchases', 'Do not present any refund commitment until written commercial terms have been approved.'],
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
