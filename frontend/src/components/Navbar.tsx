export const Navbar = () => {
  return (
    <nav style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(8,14,11,0.88)', backdropFilter: 'blur(14px)', borderBottom: '1px solid #163024' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px', minHeight: 72, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#edf6ef', fontWeight: 800, fontSize: 20, letterSpacing: '-0.02em' }}>
          <span style={{ width: 12, height: 12, borderRadius: 3, background: 'linear-gradient(135deg, #34d399, #a3e635)', boxShadow: '0 0 0 4px rgba(52,211,153,0.12)' }} />
          RemoteRouter
        </a>
        <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap', fontSize: 14 }}>
          <a href="#how" style={{ color: '#b7c7bf', textDecoration: 'none' }}>The route</a>
          <a href="#features" style={{ color: '#b7c7bf', textDecoration: 'none' }}>Features</a>
          <a href="#why" style={{ color: '#b7c7bf', textDecoration: 'none' }}>Why us</a>
          <a href="#hub" style={{ color: '#b7c7bf', textDecoration: 'none' }}>3D hub</a>
          <a href="#faq" style={{ color: '#b7c7bf', textDecoration: 'none' }}>FAQ</a>
          <a href="/jobs" style={{ color: '#052e1a', background: '#34d399', padding: '10px 16px', borderRadius: 999, textDecoration: 'none', fontWeight: 700 }}>Open board</a>
        </div>
      </div>
    </nav>
  )
}
