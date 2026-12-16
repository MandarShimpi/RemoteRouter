export const Stats = () => {
  const items = [
    { value: 'Live', label: 'tech openings', note: 'Pulled from public boards' },
    { value: '4', label: 'boards connected', note: 'Jobicy, RemoteOK, WWR, Arbeitnow' },
    { value: '0 dupes', label: 'in your view', note: 'Merged into clean cards' },
  ]
  return (
    <section style={{ background: '#080e0b', padding: '24px 0 8px', color: '#edf6ef' }}>
      <div data-rv style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          {items.map((it) => (
            <div key={it.label} style={{ background: '#0f1915', border: '1px solid #1b332a', borderRadius: 16, padding: '20px 22px' }}>
              <div style={{ fontSize: 30, fontWeight: 800, color: '#34d399', marginBottom: 6 }}>{it.value}</div>
              <div style={{ fontSize: 15, color: '#edf6ef', marginBottom: 4 }}>{it.label}</div>
              <div style={{ fontSize: 13, color: '#7f968a' }}>{it.note}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
