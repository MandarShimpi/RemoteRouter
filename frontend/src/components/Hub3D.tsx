import { InteractiveCube } from '@/components/InteractiveCube'

export const Hub3D = () => {
  return (
    <section id="hub" style={{ background: '#080e0b', padding: '56px 0', color: '#edf6ef', borderTop: '1px solid #13261d' }}>
      <div data-rv style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 28, alignItems: 'center' }}>
          <div>
            <p style={{ color: '#6ee7b7', textTransform: 'uppercase', letterSpacing: '0.14em', fontSize: 12, marginBottom: 10 }}>Visual</p>
            <h2 style={{ fontSize: 'clamp(22px, 3vw, 32px)', lineHeight: 1.2, margin: '0 0 12px', fontWeight: 700 }}>
              The routing idea, in 3D
            </h2>
            <p style={{ color: '#9ca3af', lineHeight: 1.8, margin: 0, maxWidth: 520, fontSize: 15 }}>
              A small interactive model of the same concept: multiple sources in, one board out. Drag to rotate.
            </p>
          </div>
          <div style={{ border: '1px solid #1a2f26', borderRadius: 16, minHeight: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0b1411' }}>
            <InteractiveCube />
          </div>
        </div>
      </div>
    </section>
  )
}
