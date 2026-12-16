export const Features = () => {
  const features = [
    { title: 'Live and current', desc: 'The catalog refreshes on start and on demand. No stale exports.', tag: 'Live' },
    { title: 'Deduplicated', desc: 'Same role on two boards becomes one card — with every apply path kept.', tag: '1 → 1' },
    { title: 'Scored for you', desc: 'Relevance is ranked on real signals: title, tags, skills and experience.', tag: 'Score' },
    { title: 'Honest by design', desc: 'No black-box AI, no paywall. You see why a job ranks where it does.', tag: 'Open' },
    { title: 'Zero sign-up', desc: 'Browse and filter the whole catalog with no account, no email capture.', tag: 'Free' },
    { title: 'API-first', desc: 'Every filter is available over HTTP, with OpenAPI docs at /docs.', tag: 'API' },
  ]
  return (
    <section id="features" style={{ background: '#080e0b', padding: '72px 0', color: '#edf6ef' }}>
      <div data-rv style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
        <p style={{ color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.14em', fontSize: 12, marginBottom: 12 }}>Features</p>
        <h2 style={{ fontSize: 'clamp(28px, 4vw, 44px)', lineHeight: 1.1, margin: '0 0 14px', fontWeight: 700 }}>Small tool, big cleanup.</h2>
        <p style={{ color: '#9ca3af', lineHeight: 1.8, maxWidth: 620, marginBottom: 28 }}>The stuff that actually saves you time — nothing decorative.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
          {features.map((f) => (
            <div key={f.title} style={{ background: '#101a16', border: '1px solid #1d352b', borderRadius: 18, padding: 22, minHeight: 170 }}>
              <div style={{ display: 'inline-block', padding: '6px 10px', borderRadius: 999, background: 'rgba(52,211,153,0.1)', color: '#6ee7b7', fontSize: 12, fontWeight: 700, marginBottom: 14 }}>{f.tag}</div>
              <h3 style={{ margin: '0 0 10px', fontSize: 20, fontWeight: 700 }}>{f.title}</h3>
              <p style={{ margin: 0, color: '#9ca3af', lineHeight: 1.7, fontSize: 14 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
