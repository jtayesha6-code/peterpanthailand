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
          <a href="/#capabilities" onClick={() => setOpen(false)}>Capabilities</a>
          <a href="/#how" onClick={() => setOpen(false)}>How it works</a>
          <a href="/#faq" onClick={() => setOpen(false)}>FAQ</a>
          <NavLink to="/checkout" onClick={() => setOpen(false)}>Checkout</NavLink>
          <NavLink to="/contact" onClick={() => setOpen(false)}>Contact</NavLink>
        </nav>
        <a className="nav-cta" href="/#chat">Try AI <b>↗</b></a>
        <button className="menu" aria-label="Toggle navigation" onClick={() => setOpen(!open)}>
          {open ? <X/> : <Menu/>}
        </button>
      </header>
      <main>{children}</main>
      <footer>
        <div className="footer-brand"><span>P</span><div><strong>PETERPAN</strong><small>INTERNATIONAL CO., LTD.</small></div></div>
        <p>Intelligent technology. Human possibilities.</p>
        <div className="footer-links">
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/refund">Refund</Link>
          <Link to="/checkout">Checkout</Link>
          <Link to="/contact">Contact</Link>
        </div>
        <small>© {new Date().getFullYear()} PETERPAN INTERNATIONAL CO., LTD.</small>
      </footer>
    </div>
  )
}
