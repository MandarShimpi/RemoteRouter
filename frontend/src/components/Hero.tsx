export const Hero = () => {
  return (
    <section style={{ background: '#080e0b', color: '#edf6ef', padding: '88px 0 56px', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 60% 50% at 50% -10%, rgba(52,211,153,0.18), transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', top: -120, right: -80, width: 320, height: 320, borderRadius: '50%', border: '1px solid rgba(52,211,153,0.10)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', top: -60, right: -20, width: 200, height: 200, borderRadius: '50%', border: '1px solid rgba(163,230,53,0.08)', pointerEvents: 'none' }} />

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
              <a href="/#how" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 48, padding: '0 22px', borderRadius: 999, border: '1px solid #294235', color: '#edf6ef', textDecoration: 'none', background: 'rgba(255,255,255,0.02)' }}>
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

          <div data-rv style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 420 }}>
            <HeroFolder />
          </div>
        </div>
      </div>
    </section>
  )
}

function HeroFolder() {
  return (
    <div
      className="rr-folder-scene"
      aria-label="Interactive 3D folder showing remote job cards"
      role="img"
      tabIndex={0}
      onMouseMove={(e) => {
        const el = e.currentTarget
        const r = el.getBoundingClientRect()
        const x = (e.clientX - r.left) / r.width - 0.5
        const y = (e.clientY - r.top) / r.height - 0.5
        const folder = el.querySelector<HTMLElement>('.rr-folder')
        if (folder) folder.style.transform = `rotateX(${20 - y * 10}deg) rotateY(${-10 + x * 14}deg) translateY(-10px)`
      }}
      onMouseLeave={(e) => {
        const folder = e.currentTarget.querySelector<HTMLElement>('.rr-folder')
        if (folder) folder.style.transform = ''
      }}
      onBlur={(e) => {
        const folder = e.currentTarget.querySelector<HTMLElement>('.rr-folder')
        if (folder) folder.style.transform = ''
      }}
    >
      <style>{`
        .rr-folder-scene {
          --fx: 0deg;
          --fy: 0deg;
          width: min(100%, 460px);
          height: 420px;
          position: relative;
          perspective: 1200px;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          padding-bottom: 30px;
        }
        .rr-folder-glow {
          position: absolute;
          width: 280px;
          height: 180px;
          bottom: 40px;
          left: 50%;
          transform: translateX(-50%);
          background: radial-gradient(ellipse at center, rgba(52,211,153,0.28), rgba(163,230,53,0.06) 45%, transparent 72%);
          filter: blur(10px);
          pointer-events: none;
          transition: opacity .5s ease, transform .5s ease;
          opacity: .8;
        }
        .rr-folder-scene:hover .rr-folder-glow, .rr-folder-scene:active .rr-folder-glow, .rr-folder-scene:focus-within .rr-folder-glow { opacity: 1; transform: translateX(-50%) scale(1.1); }

        .rr-folder {
          position: relative;
          width: 320px;
          height: 220px;
          transform-style: preserve-3d;
          transform: rotateX(14deg) rotateY(-18deg);
          transition: transform .6s cubic-bezier(.22,1,.36,1);
        }
        .rr-folder-scene:hover .rr-folder,
        .rr-folder-scene:active .rr-folder,
        .rr-folder-scene:focus-within .rr-folder {
          transform: rotateX(20deg) rotateY(-10deg) translateY(-10px);
        }

        /* back plate */
        .rr-folder-back {
          position: absolute;
          inset: 0;
          background: linear-gradient(180deg, #163126 0%, #0e2119 100%);
          border: 1px solid #2a5a44;
          border-radius: 10px 14px 14px 14px;
          transform: translateZ(0px);
          box-shadow: 0 30px 70px rgba(0,0,0,0.45);
          overflow: visible;
        }
        .rr-folder-tab {
          position: absolute;
          top: -22px;
          left: 18px;
          width: 120px;
          height: 28px;
          background: linear-gradient(180deg, #1e4535 0%, #163126 100%);
          border: 1px solid #2a5a44;
          border-bottom: none;
          border-radius: 10px 10px 0 0;
          display: flex;
          align-items: center;
          padding: 0 12px;
          gap: 6px;
          color: #a7f3d0;
          font-size: 10px;
          font-family: "DM Mono", ui-monospace, monospace;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .rr-folder-tab-dot { width: 6px; height: 6px; border-radius: 50%; background: #34d399; box-shadow: 0 0 0 3px rgba(52,211,153,0.12); }

        /* cards inside */
        .rr-cards {
          position: absolute;
          left: 18px;
          right: 18px;
          top: 10px;
          bottom: 20px;
          transform-style: preserve-3d;
          pointer-events: none;
        }
        .rr-job-card {
          position: absolute;
          left: 0; right: 0;
          height: 118px;
          border-radius: 12px;
          border: 1px solid #2a5a44;
          background: linear-gradient(180deg, #132a20 0%, #0f1f19 100%);
          padding: 14px 14px 12px;
          box-shadow: 0 10px 24px rgba(0,0,0,0.28);
          transform-origin: bottom center;
          transition: transform .65s cubic-bezier(.22,1,.36,1), opacity .4s ease, box-shadow .4s ease;
          backdrop-filter: blur(2px);
        }
        .rr-job-card .jc-source {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 9px;
          font-family: "DM Mono", ui-monospace, monospace;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #6ee7b7;
          margin-bottom: 8px;
        }
        .rr-job-card .jc-source i { width: 5px; height: 5px; border-radius: 50%; background: #34d399; display: inline-block; }
        .rr-job-card .jc-title { font-size: 15px; font-weight: 700; color: #edf6ef; line-height: 1.25; margin-bottom: 5px; letter-spacing: -0.01em; }
        .rr-job-card .jc-meta { font-size: 11px; color: #86a094; }
        .rr-job-card .jc-pill {
          position: absolute;
          top: 12px; right: 12px;
          font-size: 9px;
          padding: 4px 8px;
          border-radius: 999px;
          background: rgba(52,211,153,0.1);
          border: 1px solid rgba(52,211,153,0.2);
          color: #a7f3d0;
        }

        .rr-job-card.c1 { transform: translateY(30px) translateZ(10px) rotate(-2deg); z-index: 1; }
        .rr-job-card.c2 { transform: translateY(38px) translateZ(20px) rotate(1.5deg); z-index: 2; opacity: .95; }
        .rr-job-card.c3 { transform: translateY(46px) translateZ(30px) rotate(-1deg); z-index: 3; opacity: .9; }

        .rr-folder-scene:hover .rr-job-card.c1,
        .rr-folder-scene:active .rr-job-card.c1,
        .rr-folder-scene:focus-within .rr-job-card.c1 {
          transform: translateY(-108px) translateZ(40px) rotate(-7deg) translateX(-18px);
          box-shadow: 0 18px 36px rgba(0,0,0,0.35);
        }
        .rr-folder-scene:hover .rr-job-card.c2,
        .rr-folder-scene:active .rr-job-card.c2,
        .rr-folder-scene:focus-within .rr-job-card.c2 {
          transform: translateY(-138px) translateZ(60px) rotate(2deg) translateX(6px);
          box-shadow: 0 22px 44px rgba(0,0,0,0.38);
          opacity: 1;
        }
        .rr-folder-scene:hover .rr-job-card.c3,
        .rr-folder-scene:active .rr-job-card.c3,
        .rr-folder-scene:focus-within .rr-job-card.c3 {
          transform: translateY(-78px) translateZ(80px) rotate(8deg) translateX(34px);
          box-shadow: 0 24px 50px rgba(0,0,0,0.4);
          opacity: 1;
        }

        /* front plate */
        .rr-folder-front {
          position: absolute;
          left: -2px; right: -2px; bottom: -2px;
          height: 165px;
          background: linear-gradient(180deg, #1d4434 0%, #132d23 100%);
          border: 1px solid #3a7a5c;
          border-radius: 6px 6px 14px 14px;
          transform-origin: bottom center;
          transform: translateZ(55px) rotateX(0deg);
          transition: transform .65s cubic-bezier(.22,1,.36,1), box-shadow .5s ease;
          box-shadow: 0 8px 24px rgba(0,0,0,0.25), inset 0 1px 0 rgba(163,230,53,0.12);
          z-index: 10;
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          padding: 18px 20px;
          overflow: hidden;
        }
        .rr-folder-front::before {
          content: '';
          position: absolute;
          top: 0; left: 24px; right: 24px;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(52,211,153,0.5), transparent);
        }
        .rr-folder-scene:hover .rr-folder-front,
        .rr-folder-scene:active .rr-folder-front,
        .rr-folder-scene:focus-within .rr-folder-front {
          transform: translateZ(70px) rotateX(-32deg) translateY(14px);
          box-shadow: 0 24px 40px rgba(0,0,0,0.35), inset 0 1px 0 rgba(163,230,53,0.18);
        }
        .rr-folder-label {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .rr-folder-label strong {
          font-size: 22px;
          font-weight: 800;
          color: #edf6ef;
          letter-spacing: -0.02em;
        }
        .rr-folder-label span {
          font-size: 11px;
          color: #86a094;
          font-family: "DM Mono", ui-monospace, monospace;
          letter-spacing: 0.06em;
          text-transform: uppercase;
        }
        .rr-folder-badge {
          width: 44px; height: 44px;
          border-radius: 12px;
          background: rgba(52,211,153,0.12);
          border: 1px solid rgba(52,211,153,0.24);
          display: grid;
          place-items: center;
          color: #34d399;
          flex: none;
        }

        /* floating mini file chips */
        .rr-float-file {
          position: absolute;
          border-radius: 8px;
          border: 1px solid #264235;
          background: #0f1915;
          padding: 8px 10px;
          font-size: 10px;
          color: #9fb3a8;
          font-family: "DM Mono", ui-monospace, monospace;
          box-shadow: 0 10px 24px rgba(0,0,0,0.25);
          transition: transform .7s cubic-bezier(.22,1,.36,1), opacity .5s ease;
          z-index: 20;
          white-space: nowrap;
        }
        .rr-float-file b { color: #6ee7b7; font-weight: 600; }
        .rr-float-file.f1 { top: 28px; right: 10px; transform: translateY(30px) scale(.96); opacity: 0; }
        .rr-float-file.f2 { top: 78px; left: -10px; transform: translateY(30px) scale(.96); opacity: 0; }
        .rr-folder-scene:hover .rr-float-file.f1, .rr-folder-scene:active .rr-float-file.f1, .rr-folder-scene:focus-within .rr-float-file.f1 { transform: translateY(-10px) rotate(6deg); opacity: 1; transition-delay: .12s; }
        .rr-folder-scene:hover .rr-float-file.f2, .rr-folder-scene:active .rr-float-file.f2, .rr-folder-scene:focus-within .rr-float-file.f2 { transform: translateY(0px) rotate(-5deg); opacity: 1; transition-delay: .2s; }

        .rr-folder-hint {
          position: absolute;
          bottom: 0;
          left: 50%;
          transform: translateX(-50%);
          font-size: 11px;
          color: #5f7a6d;
          font-family: "DM Mono", ui-monospace, monospace;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          white-space: nowrap;
          transition: opacity .3s ease;
        }
        .rr-folder-scene:hover .rr-folder-hint, .rr-folder-scene:active .rr-folder-hint, .rr-folder-scene:focus-within .rr-folder-hint { opacity: 0; }

        @media (max-width: 520px) {
          .rr-folder-scene { height: 360px; transform: scale(0.88); transform-origin: center bottom; }
        }
        @media (prefers-reduced-motion: reduce) {
          .rr-folder, .rr-folder-front, .rr-job-card, .rr-float-file, .rr-folder-glow { transition: none !important; }
        }
      `}</style>

      <div className="rr-folder-glow" />
      <div className="rr-float-file f1"><b>resume.pdf</b> · matched</div>
      <div className="rr-float-file f2"><b>4 sources</b> · synced</div>

      <div className="rr-folder">
        <div className="rr-folder-back">
          <div className="rr-folder-tab"><span className="rr-folder-tab-dot" />Remote Roles</div>
          <div className="rr-cards">
            <div className="rr-job-card c1">
              <span className="jc-pill">94% match</span>
              <div className="jc-source"><i />RemoteOK</div>
              <div className="jc-title">Senior Frontend Engineer</div>
              <div className="jc-meta">Vercel · Worldwide · Full-time</div>
            </div>
            <div className="rr-job-card c2">
              <span className="jc-pill" style={{ background: 'rgba(163,230,53,0.1)', borderColor: 'rgba(163,230,53,0.22)', color: '#d9f99d' }}>New</span>
              <div className="jc-source"><i />Jobicy</div>
              <div className="jc-title">Full Stack Developer</div>
              <div className="jc-meta">Stripe · Remote Europe</div>
            </div>
            <div className="rr-job-card c3">
              <span className="jc-pill">Apply ↗</span>
              <div className="jc-source"><i />We Work Remotely</div>
              <div className="jc-title">Product Designer</div>
              <div className="jc-meta">Linear · Anywhere</div>
            </div>
          </div>
        </div>

        <div className="rr-folder-front">
          <div className="rr-folder-label">
            <strong>Job Matches</strong>
            <span>routed to you</span>
          </div>
          <div className="rr-folder-badge" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M5 12h9m0 0-3-3m3 3-3 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M16 7h2a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
              <circle cx="7" cy="12" r="2" stroke="currentColor" strokeWidth="1.6"/>
            </svg>
          </div>
        </div>
      </div>

      <div className="rr-folder-hint">hover to open</div>
    </div>
  )
}

