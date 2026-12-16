export const Footer = () => {
  return (
    <footer style={{ background: '#060b09', color: '#edf6ef', padding: '40px 0', borderTop: '1px solid #163024' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24, alignItems: 'start' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 800, fontSize: 20, marginBottom: 10 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: '#34d399' }} />
            RemoteRouter
          </div>
          <p style={{ color: '#86a094', lineHeight: 1.7, margin: 0, maxWidth: 320 }}>
            Every remote tech job, routed to one place. Built for focused job search.
          </p>
        </div>
        <div>
          <div style={{ color: '#6ee7b7', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 10 }}>Product</div>
          <div style={{ display: 'grid', gap: 8 }}>
            <a href="/jobs" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Job board</a>
            <a href="#how" style={{ color: '#cbd5e1', textDecoration: 'none' }}>How it works</a>
            <a href="#features" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Features</a>
          </div>
        </div>
        <div>
          <div style={{ color: '#6ee7b7', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 10 }}>Legal</div>
          <div style={{ display: 'grid', gap: 8 }}>
            <a href="/privacy" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Privacy</a>
            <a href="/terms" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Terms</a>
          </div>
        </div>
      </div>
      <div style={{ maxWidth: 1100, margin: '24px auto 0', padding: '18px 24px 0', borderTop: '1px solid #13261d', color: '#7f968a', fontSize: 14, display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <span>© 2026 RemoteRouter. Built with Python/FastAPI.</span>
        <span>Made by <span style={{ color: '#a7f3d0' }}>Mandar</span>. No data is stored about you.</span>
      </div>
    </footer>
  )
}
