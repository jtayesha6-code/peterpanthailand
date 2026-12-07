import { lazy, Suspense, useState } from 'react'
import { ArrowRight, BrainCircuit, Code2, Languages, LineChart, ShieldCheck, Sparkles } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import Layout from '../components/Layout'

const Chat = lazy(() => import('../components/Chat'))

const lineData = [
  { name: 'Mon', value: 32 }, { name: 'Tue', value: 44 }, { name: 'Wed', value: 39 },
  { name: 'Thu', value: 58 }, { name: 'Fri', value: 51 }, { name: 'Sat', value: 72 }, { name: 'Sun', value: 84 },
]
const barData = [{ name: 'Text', value: 86 }, { name: 'Code', value: 74 }, { name: 'Data', value: 61 }, { name: 'Language', value: 92 }]
const pieData = [{ name: 'Writing', value: 38 }, { name: 'Analysis', value: 27 }, { name: 'Coding', value: 21 }, { name: 'Other', value: 14 }]
const colors = ['#38d6c4', '#6d79ff', '#b074ff', '#526174']

const faqs = [
  ['What can PeterPan AI help with?', 'It can assist with general questions, writing, summarization, calculations, translation, coding explanations, and everyday information tasks.'],
  ['Is this connected to a live AI provider?', 'Yes. PeterPan AI connects to xAI through a secure Cloudflare Pages function. API credentials are kept server-side.'],
  ['Is my conversation private?', 'Conversations are stored locally in your browser. Server-side processing will depend on the provider configuration and policies.'],
  ['Can I use it on mobile?', 'Yes. The interface is responsive and can expand to a full-screen mobile chat experience.'],
  ['Can I subscribe or make a one-time payment?', 'Available active subscriptions and one-time prices are listed in Checkout. Payments are completed through Stripe-hosted Checkout.'],
]

export default function Landing() {
  const [faq, setFaq] = useState<number | null>(0)
  return (
    <Layout>
      <section className="hero">
        <div className="grid-bg"/>
        <div className="hero-copy">
          <div className="eyebrow"><span/> AI-POWERED DIGITAL ASSISTANCE</div>
          <h1>Intelligence,<br/><em>without limits.</em></h1>
          <p>Meet a new generation of AI assistance—designed to understand, create, and transform the way you work.</p>
          <div className="hero-actions">
            <a className="button primary" href="#chat">Experience PeterPan AI <ArrowRight size={18}/></a>
            <a className="button secondary" href="#capabilities">Explore capabilities</a>
          </div>
          <div className="trust"><ShieldCheck size={16}/><span>Privacy-first architecture</span><i/><span>Cloud-ready</span></div>
        </div>
        <div className="hero-visual">
          <div className="orbit orbit-one"/>
          <div className="orbit orbit-two"/>
          <div className="core"><div className="core-inner"><BrainCircuit size={54}/></div></div>
          <span className="node n1">LANGUAGE</span><span className="node n2">ANALYSIS</span><span className="node n3">CREATION</span>
        </div>
      </section>

      <section className="chat-section" id="chat">
        <div className="section-heading">
          <span>01 / ASSISTANT</span>
          <h2>One conversation.<br/><em>Infinite possibilities.</em></h2>
          <p>Ask questions, explore ideas, and get intelligent support in your language.</p>
        </div>
        <Suspense fallback={<div className="chat-window"><div className="chat-empty"><p>Loading assistant…</p></div></div>}><Chat /></Suspense>
      </section>

      <section className="capabilities" id="capabilities">
        <div className="section-heading compact"><span>02 / CAPABILITIES</span><h2>Built for <em>everything.</em></h2></div>
        <div className="cap-grid">
          {[
            [Sparkles, 'Creative intelligence', 'Transform ideas into clear language, concepts, summaries, and polished content.'],
            [Languages, 'Multilingual fluency', 'Communicate across languages while preserving context and intent.'],
            [Code2, 'Developer support', 'Explain code, identify patterns, draft examples, and troubleshoot concepts.'],
            [LineChart, 'Insightful analysis', 'Structure information, compare options, and make complex topics easier to understand.'],
          ].map(([Icon, title, text]: any, index) => (
            <article className="cap-card" key={title}>
              <span>0{index + 1}</span><Icon/><h3>{title}</h3><p>{text}</p><ArrowRight/>
            </article>
          ))}
        </div>
      </section>

      <section className="insights">
        <div className="section-heading compact"><span>03 / INFORMATION</span><h2>Clarity through <em>data.</em></h2></div>
        <p className="demo-label">Illustrative interface data only — not company performance</p>
        <div className="chart-grid">
          <article className="chart-card"><header><div><span>ACTIVITY TREND</span><strong>Illustrative interaction index</strong></div><b>+18.2%</b></header><div className="chart"><ResponsiveContainer><AreaChart data={lineData}><defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#58bda9" stopOpacity={.5}/><stop offset="100%" stopColor="#58bda9" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#183043" vertical={false}/><XAxis dataKey="name" stroke="#71879a" tickLine={false} axisLine={false}/><Tooltip/><Area type="monotone" dataKey="value" stroke="#65d2bb" fill="url(#area)"/></AreaChart></ResponsiveContainer></div></article>
          <article className="chart-card"><header><span>USE CASE MIX</span><strong>Illustrative demand</strong></header><div className="chart"><ResponsiveContainer><BarChart data={barData}><CartesianGrid stroke="#183043" vertical={false}/><XAxis dataKey="name" stroke="#71879a" tickLine={false} axisLine={false}/><Tooltip/><Bar dataKey="value" fill="#747ff2" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer></div></article>
          <article className="chart-card"><header><span>CAPABILITY SHARE</span><strong>Illustrative distribution</strong></header><div className="chart donut"><ResponsiveContainer><PieChart><Pie data={pieData} innerRadius={58} outerRadius={84} paddingAngle={3} dataKey="value">{pieData.map((_, i) => <Cell key={i} fill={colors[i]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer><div className="legend">{pieData.map((item, i) => <span key={item.name}><i style={{background: colors[i]}}/> {item.name}</span>)}</div></div></article>
        </div>
      </section>

      <section className="how" id="how">
        <div className="section-heading compact"><span>04 / HOW IT WORKS</span><h2>From question to <em>answer.</em></h2></div>
        <div className="steps">
          {[['01','Ask','Share your question in natural language.'],['02','Understand','Your request is securely structured for the AI model.'],['03','Create','Receive a clear, contextual response in real time.']].map(([num,title,text]) => (
            <article key={num}><span>{num}</span><h3>{title}</h3><p>{text}</p></article>
          ))}
        </div>
      </section>

      <section className="faq" id="faq">
        <div className="section-heading compact"><span>05 / FAQ</span><h2>Questions,<br/><em>answered.</em></h2></div>
        <div className="faq-list">
          {faqs.map(([question, answer], index) => (
            <article className={faq === index ? 'active' : ''} key={question}>
              <button onClick={() => setFaq(faq === index ? null : index)}><b>0{index + 1}</b><strong>{question}</strong><i>{faq === index ? '−' : '+'}</i></button>
              {faq === index && <p>{answer}</p>}
            </article>
          ))}
        </div>
      </section>

      <section className="cta">
        <div className="cta-glow"/>
        <span>THE NEXT CONVERSATION STARTS HERE</span>
        <h2>What will you <em>create?</em></h2>
        <a className="button primary" href="#chat">Start a conversation <ArrowRight size={18}/></a>
      </section>
    </Layout>
  )
}
