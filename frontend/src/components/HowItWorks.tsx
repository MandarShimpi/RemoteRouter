export const HowItWorks = () => {
  const steps = [
    { title: 'Collect', text: 'Pulls public listings from Jobicy, RemoteOK, We Work Remotely and Arbeitnow.' },
    { title: 'Normalize & dedupe', text: 'Maps fields into one schema and folds duplicate postings into a single card while keeping source links.' },
    { title: 'Search & filter', text: 'The board supports keyword search, source/remote filters, and sorting (newest or relevance).' },
    { title: 'Apply at the source', text: 'Every card links out to the original posting or employer apply page.' },
  ]

  return (
    <section id="how" style={{ background: '#0a120f', padding: '72px 0', color: '#edf6ef', borderTop: '1px solid #13261d', borderBottom: '1px solid #13261d' }}>
      <div data-rv style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 36, alignItems: 'start' }}>
          <div>
            <p style={{ color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.14em', fontSize: 12, marginBottom: 12 }}>How it works</p>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 42px)', lineHeight: 1.15, margin: '0 0 14px', fontWeight: 700 }}>One feed, four sources.</h2>
            <p style={{ color: '#9ca3af', lineHeight: 1.8, margin: 0, maxWidth: 520 }}>
              RemoteRouter aggregates public remote-tech listings into one searchable board. The goal is simple: fewer tabs, less duplicate checking.
            </p>
          </div>

          <div style={{ display: 'grid', gap: 0, borderTop: '1px solid #1b332a' }}>
            {steps.map((s, i) => (
              <div key={s.title} style={{ display: 'grid', gridTemplateColumns: '40px 1fr', gap: 14, padding: '16px 0', borderBottom: '1px solid #1b332a' }}>
                <div style={{ color: '#34d399', fontSize: 13, fontFamily: 'ui-monospace, SFMono-Regular, monospace', paddingTop: 2 }}>0{i + 1}</div>
                <div>
                  <h3 style={{ margin: '0 0 6px', fontSize: 17, fontWeight: 700, color: '#edf6ef' }}>{s.title}</h3>
                  <p style={{ margin: 0, color: '#9ca3af', lineHeight: 1.75, fontSize: 14 }}>{s.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
