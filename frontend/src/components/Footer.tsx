export const Footer = () => {
  return (
    <footer style={{ background: '#060b09', color: '#edf6ef', padding: '40px 0', borderTop: '1px solid #163024' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24, alignItems: 'start' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 800, fontSize: 20, marginBottom: 10 }}>
            <img src="/favicon.svg" alt="" aria-hidden="true" style={{ width: 28, height: 28, borderRadius: 8, display: 'block' }} />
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
            <a href="/#how" style={{ color: '#cbd5e1', textDecoration: 'none' }}>How it works</a>
            <a href="/#features" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Features</a>
          </div>
        </div>
        <div>
          <div style={{ color: '#6ee7b7', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 10 }}>Contact</div>
          <div style={{ display: 'grid', gap: 8 }}>
            <a href="https://github.com/MandarShimpi" target="_blank" rel="noreferrer" style={{ color: '#cbd5e1', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ flex: 'none' }}>
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2.17c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a10.98 10.98 0 0 1 5.77 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.24 2.75.12 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.79.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/>
              </svg>
              GitHub
            </a>
            <a href="https://github.com/MandarShimpi/RemoteRouter" target="_blank" rel="noreferrer" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Project repo</a>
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
        <span>Made by <a href="https://github.com/MandarShimpi" target="_blank" rel="noreferrer" style={{ color: '#a7f3d0', textDecoration: 'none', fontWeight: 600 }}>Mandar</a>. No data is stored about you.</span>
      </div>
    </footer>
  )
}
