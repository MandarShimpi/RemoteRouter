export const LiveJobs = () => {
  const sample = [
    { source: 'Jobicy', title: 'Senior Full Stack Engineer', meta: 'Remote · Worldwide · Full-time' },
    { source: 'RemoteOK', title: 'Backend Engineer (Python)', meta: 'Remote · Europe · Contract' },
    { source: 'We Work Remotely', title: 'Product Designer', meta: 'Remote · US · Full-time' },
    { source: 'Arbeitnow', title: 'DevOps / Platform Engineer', meta: 'Remote · Germany · Full-time' },
  ]
  return (
    <section style={{ background: '#080e0b', padding: '72px 0', color: '#edf6ef' }}>
      <div data-rv style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'end', flexWrap: 'wrap', marginBottom: 24 }}>
          <div>
            <p style={{ color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.14em', fontSize: 12, marginBottom: 12 }}>Live catalog</p>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 44px)', lineHeight: 1.1, margin: '0 0 10px', fontWeight: 700 }}>Fresh off the wire.</h2>
            <p style={{ color: '#9ca3af', margin: 0 }}>Real openings, pulled from the boards just now. Auto-refresh every 5 hrs.</p>
          </div>
          <a href="/jobs" style={{ color: '#34d399', textDecoration: 'none', fontWeight: 600 }}>See all jobs →</a>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 18 }}>
          <select style={{ padding: '12px 14px', border: '1px solid #264235', borderRadius: 10, background: '#0f1915', color: '#edf6ef', fontSize: 14 }}>
            <option value="">All sources</option>
            <option value="Jobicy">Jobicy</option>
            <option value="RemoteOK">RemoteOK</option>
            <option value="We Work Remotely">We Work Remotely</option>
            <option value="Arbeitnow">Arbeitnow</option>
          </select>
          <input type="text" placeholder="Search roles, companies, skills..." style={{ padding: '12px 14px', border: '1px solid #264235', borderRadius: 10, background: '#0f1915', color: '#edf6ef', fontSize: 14, minWidth: 0 }} />
          <select style={{ padding: '12px 14px', border: '1px solid #264235', borderRadius: 10, background: '#0f1915', color: '#edf6ef', fontSize: 14 }}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="relevance">Best match</option>
          </select>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
          {sample.map((j) => (
            <article key={j.title} style={{ background: '#101a16', border: '1px solid #1d352b', borderRadius: 16, padding: 20 }}>
              <div style={{ color: '#6ee7b7', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>via {j.source}</div>
              <h3 style={{ margin: '0 0 8px', fontSize: 20, lineHeight: 1.3, fontWeight: 700 }}>{j.title}</h3>
              <p style={{ margin: 0, color: '#8fa79a', fontSize: 14, lineHeight: 1.6 }}>{j.meta}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
