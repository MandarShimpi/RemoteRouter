export const Showcase = () => {
  const jobs = [
    { role: 'Senior Frontend Engineer', company: 'Acme Labs', meta: 'Remote · Worldwide', match: '92% match', tags: ['React', 'TypeScript'] },
    { role: 'Backend Python Engineer', company: 'Northstar', meta: 'Remote · Europe', match: '88% match', tags: ['Python', 'FastAPI'] },
    { role: 'DevOps Engineer', company: 'Cloudship', meta: 'Remote · US', match: '84% match', tags: ['AWS', 'Terraform'] },
  ]
  return (
    <section style={{ background: '#080e0b', padding: '72px 0', color: '#edf6ef' }}>
      <div data-rv style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 32, alignItems: 'start' }}>
          <div>
            <p style={{ color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.14em', fontSize: 12, marginBottom: 12 }}>The board</p>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 44px)', lineHeight: 1.1, margin: '0 0 16px', fontWeight: 700 }}>Signal over noise.</h2>
            <p style={{ color: '#9ca3af', lineHeight: 1.8, marginBottom: 20, maxWidth: 480 }}>
              Instead of ten tabs and duplicate listings, you get one clean feed with the context that matters: source, role, location, and a direct apply path.
            </p>
            <div style={{ display: 'grid', gap: 10 }}>
              {['Unified feed from 4 sources', 'Duplicates merged automatically', 'Direct links to employer pages'].map((t) => (
                <div key={t} style={{ display: 'flex', gap: 10, color: '#cbd5e1' }}><span style={{ color: '#34d399' }}>✓</span><span>{t}</span></div>
              ))}
            </div>
          </div>
          <div style={{ display: 'grid', gap: 14 }}>
            {jobs.map((j) => (
              <div key={j.role} style={{ background: '#101a16', border: '1px solid #1d352b', borderRadius: 16, padding: 18, display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>{j.role}</div>
                    <div style={{ color: '#8fa79a', fontSize: 14 }}>{j.company} · {j.meta}</div>
                  </div>
                  <span style={{ color: '#052e1a', background: '#86efac', padding: '6px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>{j.match}</span>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {j.tags.map((t) => <span key={t} style={{ border: '1px solid #244035', color: '#b7d7c8', padding: '5px 10px', borderRadius: 999, fontSize: 12 }}>{t}</span>)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
