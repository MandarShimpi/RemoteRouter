export const HowItWorks = () => {
  const steps = [
    { n: '01', title: 'Fetch', desc: 'Four public boards are polled and normalized into one schema.' },
    { n: '02', title: 'Merge', desc: 'Duplicate roles are folded into one clean card with all apply paths kept.' },
    { n: '03', title: 'Score', desc: 'Each listing is ranked by real signals: title, tags, skills, and experience.' },
    { n: '04', title: 'Route', desc: 'You click through to the employer’s own apply page. No middleman.' },
  ]
  return (
    <section id="how" style={{ background: '#0a120f', padding: '72px 0', color: '#edf6ef', borderTop: '1px solid #13261d', borderBottom: '1px solid #13261d' }}>
      <div data-rv style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
        <p style={{ color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.14em', fontSize: 12, marginBottom: 12 }}>The route</p>
        <h2 style={{ fontSize: 'clamp(28px, 4vw, 44px)', lineHeight: 1.1, margin: '0 0 14px', fontWeight: 700 }}>From noisy boards to one shortlist.</h2>
        <p style={{ color: '#9ca3af', lineHeight: 1.8, maxWidth: 620, marginBottom: 28 }}>A simple pipeline that does the boring work for you.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          {steps.map((s) => (
            <div key={s.n} style={{ background: '#0f1915', border: '1px solid #1b332a', borderRadius: 18, padding: 22 }}>
              <div style={{ color: '#34d399', fontSize: 13, fontWeight: 700, marginBottom: 14, fontFamily: 'monospace' }}>{s.n}</div>
              <h3 style={{ margin: '0 0 10px', fontSize: 22, fontWeight: 700 }}>{s.title}</h3>
              <p style={{ margin: 0, color: '#9ca3af', lineHeight: 1.7, fontSize: 14 }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
