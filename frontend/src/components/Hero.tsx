export const Hero = () => {
  return (
    <section style={{ background: '#080e0b', color: '#edf6ef', padding: '88px 0 56px', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 60% 50% at 50% -10%, rgba(52,211,153,0.18), transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px', position: 'relative' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 40, alignItems: 'center' }}>
          <div data-rv>
            <p style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.16em', fontSize: 12, marginBottom: 18, padding: '8px 14px', border: '1px solid #1f3a2f', borderRadius: 999, background: 'rgba(52,211,153,0.06)' }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#34d399', boxShadow: '0 0 0 4px rgba(52,211,153,0.12)' }} />
              Remote job discovery, simplified
            </p>
            <h1 style={{ fontSize: 'clamp(36px, 6vw, 68px)', lineHeight: 0.98, margin: '0 0 20px', fontWeight: 800, letterSpacing: '-0.04em', maxWidth: 760 }}>
              Every remote tech job,{' '}
              <span style={{ color: '#34d399' }}>routed to one place.</span>
            </h1>
            <p style={{ color: '#9ca3af', fontSize: 18, lineHeight: 1.8, maxWidth: 620, margin: '0 0 28px' }}>
              We pull fresh openings from four public boards, dedupe the noise, and rank what matters — so you can spend time applying, not tab-hopping.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <a href="/jobs" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 48, padding: '0 22px', borderRadius: 999, background: '#34d399', color: '#052e1a', fontWeight: 700, textDecoration: 'none' }}>
                Explore jobs →
              </a>
              <a href="#how" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 48, padding: '0 22px', borderRadius: 999, border: '1px solid #294235', color: '#edf6ef', textDecoration: 'none', background: 'rgba(255,255,255,0.02)' }}>
                See the route
              </a>
            </div>
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginTop: 28, color: '#86a094', fontSize: 14 }}>
              <span>✓ No sign-up</span>
              <span>✓ No paywall</span>
              <span>✓ Direct apply links</span>
            </div>

            <div style={{ marginTop: 36, display: 'flex', alignItems: 'center', gap: 12, color: '#5f7a6d', fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
              <span style={{ width: 1, height: 28, background: 'linear-gradient(to bottom, #34d399, transparent)' }} />
              <span>Scroll to explore</span>
            </div>
          </div>
          <div data-rv style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {[
              { k: 'Sources', v: '4 boards', s: 'Jobicy, RemoteOK, WWR, Arbeitnow' },
              { k: 'Refresh', v: 'Auto', s: 'Fresh on load + every 5 hrs' },
              { k: 'Deduped', v: '1 → 1', s: 'Same role merged into one card' },
              { k: 'Scoring', v: 'Transparent', s: 'Rule-based, no black box' },
            ].map((card) => (
              <div key={card.k} style={{ background: 'linear-gradient(180deg, rgba(18,30,24,0.95), rgba(10,18,14,0.95))', border: '1px solid #1f3a2f', borderRadius: 18, padding: 20, minHeight: 140 }}>
                <div style={{ color: '#6ee7b7', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>{card.k}</div>
                <div style={{ fontSize: 28, fontWeight: 700, color: '#edf6ef', marginBottom: 8 }}>{card.v}</div>
                <div style={{ color: '#8fa79a', fontSize: 13, lineHeight: 1.6 }}>{card.s}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
