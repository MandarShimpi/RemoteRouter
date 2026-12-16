import { useEffect, useRef, useState } from 'react'

const faces = [
  { label: 'Sources', value: '4 boards', color: '#34d399' },
  { label: 'Pipeline', value: 'Fetch → Score', color: '#a3e635' },
  { label: 'Match', value: 'Ranked for you', color: '#34d399' },
  { label: 'Apply', value: 'Direct to employer', color: '#a3e635' },
  { label: 'Deduped', value: '1 role = 1 card', color: '#34d399' },
  { label: 'Live', value: 'Always fresh', color: '#a3e635' },
]

export const InteractiveCube = () => {
  const [rot, setRot] = useState({ x: -20, y: 25 })
  const dragging = useRef(false)
  const last = useRef({ x: 0, y: 0 })
  const vel = useRef({ x: 0, y: 0.25 })
  const raf = useRef<number | null>(null)

  useEffect(() => {
    const tick = () => {
      if (!dragging.current) {
        vel.current.x *= 0.95
        vel.current.y *= 0.95
        if (Math.abs(vel.current.y) < 0.12) vel.current.y = 0.12
        setRot((r) => ({ x: Math.max(-60, Math.min(60, r.x + vel.current.x)), y: r.y + vel.current.y }))
      }
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => { if (raf.current) cancelAnimationFrame(raf.current) }
  }, [])

  const onDown = (e: React.PointerEvent) => {
    dragging.current = true
    last.current = { x: e.clientX, y: e.clientY }
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  const onMove = (e: React.PointerEvent) => {
    if (!dragging.current) return
    const dx = e.clientX - last.current.x
    const dy = e.clientY - last.current.y
    last.current = { x: e.clientX, y: e.clientY }
    vel.current = { x: -dy * 0.25, y: dx * 0.25 }
    setRot((r) => ({ x: Math.max(-60, Math.min(60, r.x - dy * 0.35)), y: r.y + dx * 0.35 }))
  }
  const onUp = () => { dragging.current = false }

  const size = 180
  const half = size / 2
  const faceStyle = (transform: string, accent: string): React.CSSProperties => ({
    position: 'absolute',
    width: size,
    height: size,
    border: `1px solid ${accent}55`,
    background: 'linear-gradient(180deg, rgba(16,24,19,0.96), rgba(8,14,11,0.96))',
    boxShadow: `inset 0 0 0 1px ${accent}22, 0 0 30px rgba(52,211,153,0.08)`,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backfaceVisibility: 'hidden',
    borderRadius: 12,
    transform,
    color: '#edf6ef',
    padding: 16,
    textAlign: 'center',
  })

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
      <div
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={onUp}
        style={{ width: 260, height: 260, perspective: 800, cursor: 'grab', touchAction: 'none' }}
        aria-label="Interactive 3D routing cube"
      >
        <div
          style={{
            width: size,
            height: size,
            position: 'relative',
            top: 40,
            left: 40,
            transformStyle: 'preserve-3d',
            transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`,
            transition: dragging.current ? 'none' : 'transform 0.05s linear',
          }}
        >
          <div style={faceStyle(`translateZ(${half}px)`, '#34d399')}>
            <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#34d399', marginBottom: 8 }}>{faces[0].label}</div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>{faces[0].value}</div>
          </div>
          <div style={faceStyle(`rotateY(180deg) translateZ(${half}px)`, '#a3e635')}>
            <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#a3e635', marginBottom: 8 }}>{faces[1].label}</div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{faces[1].value}</div>
          </div>
          <div style={faceStyle(`rotateY(90deg) translateZ(${half}px)`, '#34d399')}>
            <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#34d399', marginBottom: 8 }}>{faces[2].label}</div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{faces[2].value}</div>
          </div>
          <div style={faceStyle(`rotateY(-90deg) translateZ(${half}px)`, '#a3e635')}>
            <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#a3e635', marginBottom: 8 }}>{faces[3].label}</div>
            <div style={{ fontSize: 17, fontWeight: 700 }}>{faces[3].value}</div>
          </div>
          <div style={faceStyle(`rotateX(90deg) translateZ(${half}px)`, '#34d399')}>
            <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#34d399', marginBottom: 8 }}>{faces[4].label}</div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{faces[4].value}</div>
          </div>
          <div style={faceStyle(`rotateX(-90deg) translateZ(${half}px)`, '#a3e635')}>
            <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#a3e635', marginBottom: 8 }}>{faces[5].label}</div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{faces[5].value}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
