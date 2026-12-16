export const WhyUs = () => {
  const items = [
    { title: 'One shortlist', desc: 'Four boards are merged, deduplicated and scored into a single ranked list.' },
    { title: 'Explained scores', desc: 'Every match carries a plain-language "why", so nothing feels like a black box.' },
    { title: 'Your data stays yours', desc: 'No account, no tracking, no stored resume. We only read public listings.' },
    { title: 'Straight to the source', desc: 'Apply links point at the employer — we never stand between you and the role.' },
  ]
  return (
    <section id="why" style={{ background: '#0a120f', padding: '72px 0', color: '#edf6ef', borderTop: '1px solid #13261d', borderBottom: '1px solid #13261d' }}>
      <div data-rv style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 32 }}>
          <div>
            <p style={{ color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.14em', fontSize: 12, marginBottom: 12 }}>Why RemoteRouter</p>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 44px)', lineHeight: 1.1, margin: '0 0 16px', fontWeight: 700 }}>Less tab-hopping. More applying.</h2>
            <p style={{ color: '#9ca3af', lineHeight: 1.8, maxWidth: 480 }}>
              Job search is noisy. We built the smallest thing that cuts the noise without asking you to trust a black box or pay for a subscription.
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            {items.map((it) => (
              <div key={it.title} style={{ background: '#0f1915', border: '1px solid #1b332a', borderRadius: 16, padding: 20 }}>
                <h3 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 700, color: '#edf6ef' }}>{it.title}</h3>
                <p style={{ margin: 0, color: '#9ca3af', lineHeight: 1.7, fontSize: 14 }}>{it.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
