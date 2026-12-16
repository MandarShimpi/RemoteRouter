import { useEffect, useState } from 'react'

type Job = {
  id: string
  source: string
  title: string
  company: string
  location: string | null
  remote: boolean | null
  job_type: string | null
  source_tags?: string[]
  posted_at: string | null
  apply_url: string | null
  source_url: string | null
}

type JobsResponse = { jobs: Job[]; total: number; fetched_at?: string | null }

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

function timeAgo(dateStr: string | null) {
  if (!dateStr) return null
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return null
  const diff = Date.now() - d.getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${Math.max(1, mins)}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 30) return `${days}d ago`
  return d.toLocaleDateString()
}

export const LiveJobs = () => {
  const [jobs, setJobs] = useState<Job[]>([])
  const [total, setTotal] = useState(0)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const res = await fetch(`${API_URL}/jobs?limit=6&sort_by=newest`)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data: JobsResponse = await res.json()
        if (!alive) return
        setJobs((data.jobs || []).slice(0, 6))
        setTotal(data.total || 0)
        setStatus('ready')
      } catch {
        if (alive) setStatus('error')
      }
    })()
    return () => { alive = false }
  }, [])

  return (
    <section style={{ background: '#080e0b', padding: '72px 0', color: '#edf6ef' }}>
      <div data-rv style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'end', flexWrap: 'wrap', marginBottom: 24 }}>
          <div style={{ maxWidth: 720 }}>
            <p style={{ color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.14em', fontSize: 12, marginBottom: 12 }}>Live board</p>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 44px)', lineHeight: 1.1, margin: '0 0 10px', fontWeight: 700 }}>What’s on the board now</h2>
            <p style={{ color: '#9ca3af', margin: 0, lineHeight: 1.8 }}>
              Real listings pulled from the connected sources. {status === 'ready' && total > 0 ? `${total} roles currently in the feed.` : 'Open the full board for search and filters.'}
            </p>
          </div>
          <a href="/jobs" style={{ color: '#34d399', textDecoration: 'none', fontWeight: 600 }}>Open full board →</a>
        </div>

        {status === 'loading' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} style={{ background: '#0f1915', border: '1px solid #1b332a', borderRadius: 16, padding: 20, minHeight: 170, opacity: 0.55 }}>
                <div style={{ height: 10, width: 80, background: '#1a2f26', borderRadius: 999, marginBottom: 14 }} />
                <div style={{ height: 16, width: '85%', background: '#1a2f26', borderRadius: 6, marginBottom: 10 }} />
                <div style={{ height: 12, width: '55%', background: '#162822', borderRadius: 6 }} />
              </div>
            ))}
          </div>
        )}

        {status === 'error' && (
          <div style={{ background: '#0f1915', border: '1px solid #1b332a', borderRadius: 16, padding: 20, color: '#9ca3af' }}>
            Couldn’t load the live feed right now. <a href="/jobs" style={{ color: '#34d399' }}>Open the job board</a> to try again.
          </div>
        )}

        {status === 'ready' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
            {jobs.map((job) => {
              const href = job.apply_url || job.source_url || '/jobs'
              const posted = timeAgo(job.posted_at)
              return (
                <a key={job.id} href={href} target="_blank" rel="noreferrer" style={{ textDecoration: 'none', color: 'inherit', background: '#101a16', border: '1px solid #1d352b', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', minHeight: 170 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start', marginBottom: 10 }}>
                    <span style={{ color: '#6ee7b7', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{job.source}</span>
                    {posted ? <span style={{ color: '#7f968a', fontSize: 12, whiteSpace: 'nowrap' }}>{posted}</span> : null}
                  </div>
                  <h3 style={{ margin: '0 0 8px', fontSize: 19, lineHeight: 1.3, fontWeight: 700, color: '#edf6ef' }}>{job.title}</h3>
                  <p style={{ margin: '0 0 10px', color: '#cbd5e1', fontSize: 14 }}>{job.company || 'Company not listed'}</p>
                  <p style={{ margin: 0, color: '#86a094', fontSize: 13, lineHeight: 1.6 }}>
                    {[job.location || (job.remote ? 'Remote' : null), job.job_type].filter(Boolean).join(' · ') || 'Location not specified'}
                  </p>
                  {(job.source_tags || []).length > 0 && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
                      {(job.source_tags || []).slice(0, 3).map((t) => (
                        <span key={t} style={{ fontSize: 11, padding: '4px 8px', borderRadius: 999, background: '#111a17', color: '#9fb3a8', border: '1px solid #22362d' }}>{t}</span>
                      ))}
                    </div>
                  )}
                </a>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
