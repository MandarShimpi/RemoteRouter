export const Faq = () => {
  const faq = [
    { question: 'Where do these jobs come from?', answer: 'Four public boards: Jobicy, RemoteOK, We Work Remotely and Arbeitnow. Listings are read from their public feeds/APIs.' },
    { question: 'How often is the list refreshed?', answer: 'On server start and when refresh is requested. The jobs page also shows when the feed was last updated.' },
    { question: 'Do I apply on RemoteRouter?', answer: 'No. Each listing keeps its original apply/source link so you apply directly on the source site.' },
    { question: 'What does "relevance" sorting mean?', answer: 'It’s a simple rule-based sort that favors query/tech-term matches in titles, tags, and descriptions. There’s no black-box model.' },
    { question: 'How does deduplication work?', answer: 'When the same role appears on multiple boards, it’s merged into one card and the original source links are kept.' },
    { question: 'Is it free?', answer: 'Yes. You can browse, filter, and open listings without an account.' },
  ]

  return (
    <section id="faq" style={{ background: '#080e0b', padding: '72px 0', color: '#edf6ef' }}>
      <div data-rv style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
        <p style={{ color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.14em', fontSize: 12, marginBottom: 12 }}>FAQ</p>
        <h2 style={{ fontSize: 'clamp(28px, 4vw, 44px)', lineHeight: 1.1, margin: '0 0 24px', fontWeight: 700 }}>Questions, answered.</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
          {faq.map((f) => (
            <details key={f.question} style={{ background: '#0f1915', border: '1px solid #1b332a', borderRadius: 16, padding: '18px 20px' }}>
              <summary style={{ fontWeight: 700, color: '#edf6ef', cursor: 'pointer', lineHeight: 1.5 }}>{f.question}</summary>
              <p style={{ margin: '12px 0 0', color: '#9ca3af', lineHeight: 1.75, fontSize: 14 }}>{f.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
