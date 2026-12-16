import { useState } from 'react'

export const Navbar = () => {
  const [open, setOpen] = useState(false)
  const linkStyle = { color: '#b7c7bf', textDecoration: 'none' } as const
  return (
    <nav style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(8,14,11,0.88)', backdropFilter: 'blur(14px)', borderBottom: '1px solid #163024' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px', minHeight: 72, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#edf6ef', fontWeight: 800, fontSize: 20, letterSpacing: '-0.02em' }}>
          <img src="/favicon.svg" alt="" aria-hidden="true" style={{ width: 30, height: 30, borderRadius: 8, display: 'block', boxShadow: '0 0 0 1px rgba(52,211,153,0.18), 0 8px 18px rgba(0,0,0,0.28)' }} />
          RemoteRouter
        </a>

        <div className="nav-links-desktop" style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap', fontSize: 14 }}>
          <a href="/#how" style={linkStyle}>The route</a>
          <a href="/#features" style={linkStyle}>Features</a>
          <a href="/#why" style={linkStyle}>Why us</a>
          <a href="/#hub" style={linkStyle}>3D hub</a>
          <a href="/#faq" style={linkStyle}>FAQ</a>
          <a href="/jobs" style={{ color: '#052e1a', background: '#34d399', padding: '10px 16px', borderRadius: 999, textDecoration: 'none', fontWeight: 700 }}>Open board</a>
        </div>

        <button
          className="nav-mobile-toggle"
          onClick={() => setOpen(v => !v)}
          aria-label="Toggle menu"
          aria-expanded={open}
          style={{ display: 'none', background: '#0f1915', border: '1px solid #264235', color: '#edf6ef', width: 42, height: 42, borderRadius: 10, cursor: 'pointer', fontSize: 18 }}
        >
          {open ? '×' : '☰'}
        </button>
      </div>

      {open && (
        <div className="nav-mobile-menu" style={{ display: 'none', borderTop: '1px solid #163024', padding: '14px 24px 18px', background: 'rgba(8,14,11,0.96)' }}>
          <div style={{ display: 'grid', gap: 12, fontSize: 14 }}>
            {[
              ['The route', '/#how'],
              ['Features', '/#features'],
              ['Why us', '/#why'],
              ['3D hub', '/#hub'],
              ['FAQ', '/#faq'],
            ].map(([label, href]) => (
              <a key={href} href={href} onClick={() => setOpen(false)} style={linkStyle}>{label}</a>
            ))}
            <a href="/jobs" onClick={() => setOpen(false)} style={{ color: '#052e1a', background: '#34d399', padding: '10px 16px', borderRadius: 999, textDecoration: 'none', fontWeight: 700, width: 'fit-content' }}>Open board</a>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 820px) {
          .nav-links-desktop { display: none !important; }
          .nav-mobile-toggle { display: inline-grid !important; place-items: center; }
          .nav-mobile-menu { display: block !important; }
        }
      `}</style>
    </nav>
  )
}
