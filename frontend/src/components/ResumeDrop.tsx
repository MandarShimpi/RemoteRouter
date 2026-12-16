export const ResumeDrop = () => {
  return (
    <section style={{ background: '#0a120f', padding: '72px 0', color: '#edf6ef', borderTop: '1px solid #13261d', borderBottom: '1px solid #13261d' }}>
      <div data-rv style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 32, alignItems: 'start' }}>
          <div>
            <p style={{ color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.14em', fontSize: 12, marginBottom: 12 }}>Match me</p>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 44px)', lineHeight: 1.1, margin: '0 0 16px', fontWeight: 700 }}>Drop your resume. Get a routed shortlist.</h2>
            <p style={{ color: '#9ca3af', lineHeight: 1.8, marginBottom: 20, maxWidth: 500 }}>
              Tell us what you do and where you are — we’ll rank the live catalog against it and hand you a shortlist of openings that fit.
            </p>
            <div style={{ display: 'grid', gap: 10 }}>
              {['Parsed locally in your browser', 'Ranked against the live catalog', 'Your file never leaves the page'].map((t) => (
                <div key={t} style={{ display: 'flex', gap: 10, color: '#cbd5e1' }}><span style={{ color: '#34d399' }}>✓</span><span>{t}</span></div>
              ))}
            </div>
          </div>
          <div style={{ background: '#0f1915', border: '1px solid #1b332a', borderRadius: 20, padding: 24 }}>
            <label style={{ display: 'block', border: '1px dashed #2f5a45', borderRadius: 16, padding: '28px 20px', textAlign: 'center', cursor: 'pointer', background: 'rgba(52,211,153,0.04)', marginBottom: 16 }}>
              <input type="file" accept=".pdf,.doc,.docx,.txt" style={{ display: 'none' }} />
              <div style={{ fontSize: 28, marginBottom: 8, color: '#34d399' }}>↑</div>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>Drop your resume here</div>
              <div style={{ color: '#86a094', fontSize: 13 }}>or click to browse · PDF, DOC or TXT</div>
            </label>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input type="email" placeholder="you@example.com" style={{ flex: '1 1 180px', padding: '12px 14px', border: '1px solid #264235', borderRadius: 10, background: '#08110d', color: '#edf6ef', fontSize: 14 }} />
              <button style={{ padding: '12px 18px', background: '#34d399', color: '#052e1a', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>Match me</button>
            </div>
            <p style={{ color: '#7f968a', fontSize: 12, lineHeight: 1.7, margin: '14px 0 0' }}>
              Your file is parsed locally and matched against the live catalog. In production, this would run the scoring pipeline.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
