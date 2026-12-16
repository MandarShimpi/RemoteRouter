import { useEffect, useState } from 'react'

type JobsResponse = { total: number; duplicates_removed?: number; sources?: { source: string }[] }

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

export const Stats = () => {
  const [stats, setStats] = useState<{ total: number | null; sources: number; dupes: number | null }>({ total: null, sources: 4, dupes: null })

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const res = await fetch(`${API_URL}/jobs?limit=1`)
        if (!res.ok) return
        const data: JobsResponse = await res.json()
        if (!alive) return
        setStats({
          total: typeof data.total === 'number' ? data.total : null,
          sources: Array.isArray(data.sources) ? data.sources.length : 4,
          dupes: typeof data.duplicates_removed === 'number' ? data.duplicates_removed : null,
        })
      } catch { /* keep defaults */ }
    })()
    return () => { alive = false }
  }, [])

  const items = [
    { value: stats.total != null ? String(stats.total) : '—', label: 'roles in feed', note: 'From the live API response' },
    { value: String(stats.sources), label: 'sources connected', note: 'Jobicy, RemoteOK, WWR, Arbeitnow' },
    { value: stats.dupes != null ? String(stats.dupes) : '—', label: 'duplicates merged', note: 'Removed in the latest snapshot' },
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
