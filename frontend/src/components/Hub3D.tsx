import { InteractiveCube } from '@/components/InteractiveCube'

export const Hub3D = () => {
  return (
    <section id="hub" style={{ background: '#080e0b', padding: '72px 0', color: '#edf6ef' }}>
      <div data-rv style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 32, alignItems: 'center' }}>
          <div>
            <p style={{ color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.14em', fontSize: 12, marginBottom: 12 }}>Under the hood</p>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 44px)', lineHeight: 1.1, margin: '0 0 16px', fontWeight: 700 }}>
              Turn the routing hub.
            </h2>
            <p style={{ color: '#9ca3af', lineHeight: 1.8, marginBottom: 20, maxWidth: 520 }}>
              This is the idea behind RemoteRouter in miniature: several inputs on the outside, one clean output in the middle. Grab the cube and spin it — drag to rotate, release to let it coast.
            </p>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12, color: '#cbd5e1' }}>
              {['Each face is a stage of the pipeline', 'Inputs arrive from four independent boards', 'One hub folds them into your shortlist'].map((t) => (
                <li key={t} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <span style={{ color: '#34d399', marginTop: 2 }}>✦</span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
          <div style={{ background: 'radial-gradient(ellipse at center, rgba(52,211,153,0.12), transparent 65%)', border: '1px solid #1f3a2f', borderRadius: 20, minHeight: 320, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <InteractiveCube />
          </div>
        </div>
      </div>
    </section>
  )
}
