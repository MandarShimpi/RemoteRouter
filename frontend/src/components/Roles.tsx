export const Roles = () => {
  const roles = [
    { title: 'Frontend', desc: 'React, Vue and modern JavaScript' },
    { title: 'Backend', desc: 'Python, Go, Java and APIs' },
    { title: 'Data & ML', desc: 'Pandas, PyTorch, SQL and analytics' },
    { title: 'DevOps & Cloud', desc: 'Kubernetes, Terraform and AWS' },
    { title: 'Mobile', desc: 'React Native, Flutter, Swift' },
    { title: 'Design & PM', desc: 'Product design and delivery' },
  ]

  return (
    <section style={{ background: '#0a120f', padding: '72px 0', color: '#edf6ef', borderTop: '1px solid #13261d', borderBottom: '1px solid #13261d' }}>
      <div data-rv style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
        <p style={{ color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.14em', fontSize: 12, marginBottom: 12 }}>Browse by track</p>
        <h2 style={{ fontSize: 'clamp(28px, 4vw, 44px)', lineHeight: 1.1, margin: '0 0 14px', fontWeight: 700 }}>Pick a track — we’ll take it from there.</h2>
        <p style={{ color: '#9ca3af', marginBottom: 24 }}>Start with what you do best.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          {roles.map((r) => (
            <a key={r.title} href="/jobs" style={{ textDecoration: 'none', background: '#0f1915', border: '1px solid #1b332a', borderRadius: 16, padding: 20, display: 'block' }}>
              <div style={{ color: '#34d399', fontWeight: 700, fontSize: 18, marginBottom: 8 }}>{r.title}</div>
              <div style={{ color: '#9ca3af', fontSize: 14, lineHeight: 1.6 }}>{r.desc}</div>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
