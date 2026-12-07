import { Link, NavLink } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'

export default function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="site">
      <header className="nav">
        <Link className="logo" to="/" aria-label="PeterPan home">
          <span>P</span><strong>PETERPAN</strong>
        </Link>
        <nav className={open ? 'nav-links open' : 'nav-links'} aria-label="Main navigation">
          <a href="/#capabilities" onClick={() => setOpen(false)}>Travel services</a>
          <a href="/#how" onClick={() => setOpen(false)}>Plan a trip</a>
          <a href="/#faq" onClick={() => setOpen(false)}>FAQ</a>
          <NavLink to="/checkout" onClick={() => setOpen(false)}>Tours &amp; prices</NavLink>
          <NavLink to="/contact" onClick={() => setOpen(false)}>Contact</NavLink>
        </nav>
        <a className="nav-cta" href="/#chat">Plan a trip <b>↗</b></a>
        <button className="menu" aria-label="Toggle navigation" onClick={() => setOpen(!open)}>
          {open ? <X/> : <Menu/>}
        </button>
      </header>
      <main>{children}</main>
      <footer>
        <div className="footer-brand"><span>P</span><div><strong>PETERPAN</strong><small>INTERNATIONAL CO., LTD.</small></div></div>
        <p>Thailand travel ideas for groups. Sandbox only — no live bookings.</p>
        <div className="footer-links">
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/refund">Refund</Link>
          <Link to="/checkout">Tours &amp; prices</Link>
          <Link to="/contact">Contact</Link>
        </div>
        <small>© {new Date().getFullYear()} PETERPAN INTERNATIONAL CO., LTD. Registered office: 24/85 Moo 9, Nong Prue, Bang Lamung, Chonburi, Thailand. Tourism licensing is not yet verified.</small>
      </footer>
    </div>
  )
}
