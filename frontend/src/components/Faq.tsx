export const Faq = () => {
  const faq = [
    { question: 'Where do these jobs come from?', answer: 'Four free public boards — Jobicy, RemoteOK, We Work Remotely and Arbeitnow. Nothing is scraped from LinkedIn, Indeed or Naukri.' },
    { question: 'How often is the list refreshed?', answer: 'On every cold start and whenever you hit refresh. You can force a fresh fetch right from the job board.' },
    { question: 'Do I apply on RemoteRouter?', answer: 'No. Each listing keeps its original apply link, so your application lands directly with the hiring team.' },
    { question: 'What does "relevance" mean?', answer: 'We score how strongly a listing reads as a technology role using the title, description and tags — no black-box model, no paid API.' },
    { question: 'How does deduplication work?', answer: 'The same role posted on two boards is folded into one card. The surviving listing keeps every original source and apply link.' },
    { question: 'Is it free?', answer: 'Yes. Browse the full catalog with no account, no email capture, and no paywall.' },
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
