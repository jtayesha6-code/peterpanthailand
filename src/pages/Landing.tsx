import { lazy, Suspense, useState } from 'react'
import { ArrowRight, Compass, Globe2, Map, ShieldCheck, Sparkles, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import Layout from '../components/Layout'

const Chat = lazy(() => import('../components/Chat'))

const lineData = [
  { name: 'Plan', value: 1 }, { name: 'Choose', value: 2 }, { name: 'Arrange', value: 3 }, { name: 'Confirm', value: 4 },
]
const barData = [{ name: 'City', value: 1 }, { name: 'Culture', value: 1 }, { name: 'Coast', value: 1 }, { name: 'Groups', value: 1 }]
const pieData = [{ name: 'Destination', value: 1 }, { name: 'Transport', value: 1 }, { name: 'Timing', value: 1 }, { name: 'Group needs', value: 1 }]
const colors = ['#38d6c4', '#6d79ff', '#b074ff', '#526174']
const travelServices: Array<[LucideIcon, string, string]> = [
  [Map, 'Group tours', 'Browse sample city, heritage, and coastal tour ideas across Thailand.'],
  [Globe2, 'Travel packages', 'Explore example group and corporate travel arrangements.'],
  [Users, 'Group transport', 'Consider airport transfers and private group transportation options.'],
  [Sparkles, 'Tailored planning', 'Shape an itinerary around your group, interests, timing, and needs.'],
]

const faqs = [
  ['What kind of trips can I explore?', 'The sample catalog focuses on Thailand group tours, travel packages, transport, and travel-arrangement services. It is not a confirmation of current availability.'],
  ['Are the listed prices live offers?', 'No. The Stripe catalog is in Sandbox/Test Mode. Prices and products are examples only, and no live booking or sale is available.'],
  ['Can the travel assistant plan in my language?', 'The chat can help with travel research and planning in multiple languages. Verify important travel, visa, safety, and schedule details with official sources.'],
  ['Can I request a custom group itinerary?', 'Use the chat to outline destinations, dates, group size, interests, and accessibility needs. A plan is informational until the company confirms it.'],
  ['Is the company licensed for tourism sales?', 'A supplied DBD certificate identifies the company and records a tourism-business objective, but it does not verify a current tourism licence. Live sales remain disabled pending licence verification.'],
]

export default function Landing() {
  const [faq, setFaq] = useState<number | null>(0)
  return (
    <Layout>
      <section className="hero">
        <div className="grid-bg"/>
        <div className="hero-copy">
          <div className="eyebrow"><span/> THAILAND GROUP TRAVEL &amp; TOUR PLANNING</div>
          <h1>Discover Thailand,<br/><em>together.</em></h1>
          <p>Explore sample group tours, travel packages, and transport options. Plan a trip with multilingual AI assistance, then confirm every detail directly before making arrangements.</p>
          <div className="hero-actions">
            <a className="button primary" href="/checkout">Explore sample trips <ArrowRight size={18}/></a>
            <a className="button secondary" href="#chat">Plan with the assistant</a>
          </div>
          <div className="trust"><ShieldCheck size={16}/><span>Sandbox only</span><i/><span>No live bookings</span></div>
        </div>
        <div className="hero-visual">
          <div className="orbit orbit-one"/>
          <div className="orbit orbit-two"/>
          <div className="core"><div className="core-inner"><Compass size={54}/></div></div>
          <span className="node n1">DISCOVER</span><span className="node n2">PLAN</span><span className="node n3">TRAVEL</span>
        </div>
      </section>

      <section className="chat-section" id="chat">
        <div className="section-heading">
          <span>01 / TRAVEL ASSISTANT</span>
          <h2>Plan a journey.<br/><em>Ask in your language.</em></h2>
          <p>Explore destinations, compare options, and shape a sample Thailand itinerary. Verify live details with the company and official sources.</p>
        </div>
        <Suspense fallback={<div className="chat-window"><div className="chat-empty"><p>Loading assistant…</p></div></div>}><Chat /></Suspense>
      </section>

      <section className="capabilities" id="capabilities">
        <div className="section-heading compact"><span>02 / TRAVEL SERVICES</span><h2>Make room for <em>discovery.</em></h2></div>
        <div className="cap-grid">
          {travelServices.map(([Icon, title, text], index) => (
            <article className="cap-card" key={title}>
              <span>0{index + 1}</span><Icon size={38}/><h3>{title}</h3><p>{text}</p><ArrowRight/>
            </article>
          ))}
        </div>
      </section>

      <section className="insights">
        <div className="section-heading compact"><span>03 / PLAN A TRIP</span><h2>From idea to <em>itinerary.</em></h2></div>
        <p className="demo-label">Illustrative planning concepts only — not schedules, availability, or company performance</p>
        <div className="chart-grid">
          <article className="chart-card"><header><div><span>TRIP PLANNING</span><strong>Example planning sequence</strong></div></header><div className="chart"><ResponsiveContainer><AreaChart data={lineData}><defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#58bda9" stopOpacity={.5}/><stop offset="100%" stopColor="#58bda9" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#183043" vertical={false}/><XAxis dataKey="name" stroke="#71879a" tickLine={false} axisLine={false}/><Tooltip/><Area type="monotone" dataKey="value" stroke="#65d2bb" fill="url(#area)"/></AreaChart></ResponsiveContainer></div></article>
          <article className="chart-card"><header><span>DESTINATION IDEAS</span><strong>Example route themes</strong></header><div className="chart"><ResponsiveContainer><BarChart data={barData}><CartesianGrid stroke="#183043" vertical={false}/><XAxis dataKey="name" stroke="#71879a" tickLine={false} axisLine={false}/><Tooltip/><Bar dataKey="value" fill="#747ff2" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer></div></article>
          <article className="chart-card"><header><span>GROUP CHECKLIST</span><strong>Planning topics</strong></header><div className="chart donut"><ResponsiveContainer><PieChart><Pie data={pieData} innerRadius={58} outerRadius={84} paddingAngle={3} dataKey="value">{pieData.map((_, i) => <Cell key={i} fill={colors[i]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer><div className="legend">{pieData.map((item, i) => <span key={item.name}><i style={{background: colors[i]}}/> {item.name}</span>)}</div></div></article>
        </div>
      </section>

      <section className="how" id="how">
        <div className="section-heading compact"><span>04 / HOW TO EXPLORE</span><h2>Plan together,<br/><em>one step at a time.</em></h2></div>
        <div className="steps">
          {[['01','Discover','Choose the places and experiences your group is curious about.'],['02','Shape','Share dates, group size, budget, and any accessibility needs.'],['03','Confirm','Treat suggestions as ideas until the company confirms every detail.']].map(([num,title,text]) => (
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
        <span>YOUR THAILAND JOURNEY STARTS WITH AN IDEA</span>
        <h2>Where will you <em>explore?</em></h2>
        <a className="button primary" href="#chat">Plan with the assistant <ArrowRight size={18}/></a>
      </section>
    </Layout>
  )
}
