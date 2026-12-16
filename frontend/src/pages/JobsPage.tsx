import { useEffect, useMemo, useState } from 'react'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'

type Job = {
  id: string
  source: string
  title: string
  company: string
  location: string | null
  remote: boolean | null
  category: string | null
  experience: string | null
  job_type: string | null
  source_tags?: string[]
  description_text?: string | null
  posted_at: string | null
  apply_url: string | null
  source_url: string | null
}

type JobsResponse = {
  jobs: Job[]
  total: number
  count: number
  limit: number
  offset: number
  sources?: { source: string; ok: boolean; count: number }[]
  fetched_at?: string | null
  stale?: boolean
  duplicates_removed?: number
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

const SOURCE_OPTIONS = ['All sources', 'Jobicy', 'RemoteOK', 'We Work Remotely', 'Arbeitnow']
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'relevance', label: 'Best match' },
]

function timeAgo(dateStr: string | null) {
  if (!dateStr) return 'Recently'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return 'Recently'
  const diff = Date.now() - d.getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${Math.max(1, mins)}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 30) return `${days}d ago`
  return d.toLocaleDateString()
}

function hostFromUrl(url: string | null | undefined) {
  if (!url) return null
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return null }
}

export function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [source, setSource] = useState('All sources')
  const [sortBy, setSortBy] = useState('newest')
  const [remoteOnly, setRemoteOnly] = useState(false)
  const [visibleCount, setVisibleCount] = useState(12)
  const [meta, setMeta] = useState<{ fetched_at?: string | null; duplicates_removed?: number; stale?: boolean }>({})

  const fetchJobs = async (opts?: { refresh?: boolean }) => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      params.set('limit', '200')
      params.set('offset', '0')
      if (source !== 'All sources') params.set('source', source)
      if (query.trim()) params.set('query', query.trim())
      if (sortBy) params.set('sort_by', sortBy)
      if (remoteOnly) params.set('remote', 'true')
      if (opts?.refresh) params.set('refresh', 'true')
      const res = await fetch(`${API_URL}/jobs?${params.toString()}`)
      if (!res.ok) throw new Error(`API error ${res.status}`)
      const data: JobsResponse = await res.json()
      setJobs(data.jobs || [])
      setTotal(data.total || 0)
      setMeta({ fetched_at: data.fetched_at, duplicates_removed: data.duplicates_removed, stale: data.stale })
    } catch (e: any) {
      setError(e?.message || 'Could not load jobs. Make sure the backend is running.')
      setJobs([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchJobs()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, sortBy, remoteOnly])

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => { fetchJobs() }, 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  const visibleJobs = useMemo(() => jobs.slice(0, visibleCount), [jobs, visibleCount])

  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>('[data-rv]')
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); obs.unobserve(e.target) } })
    }, { rootMargin: '0px 0px -5% 0px', threshold: 0.05 })
    nodes.forEach(n => obs.observe(n))
    return () => obs.disconnect()
  }, [visibleJobs.length, loading])

  const stats = useMemo(() => {
    const companies = new Set(jobs.map(j => j.company).filter(Boolean)).size
    return { total, companies }
  }, [jobs, total])

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#080e0b', color: '#edf6ef' }}>
      <Navbar />

      <section style={{ padding: '56px 0 24px', borderBottom: '1px solid #13261d', background: 'radial-gradient(ellipse 60% 50% at 50% -10%, rgba(52,211,153,0.14), transparent 70%)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
          <p style={{ color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.14em', fontSize: 12, marginBottom: 12 }}>Live board</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24, alignItems: 'end' }}>
            <div>
              <h1 style={{ fontSize: 'clamp(32px, 5vw, 56px)', lineHeight: 1.02, margin: '0 0 14px', fontWeight: 800, letterSpacing: '-0.03em' }}>
                Find your next <span style={{ color: '#34d399' }}>remote role.</span>
              </h1>
              <p style={{ color: '#9ca3af', fontSize: 17, lineHeight: 1.8, margin: 0, maxWidth: 620 }}>
                Fresh tech jobs from public boards, merged and cleaned up. No sign-up, no noise.
              </p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
              {[
                { v: String(stats.total || 0), l: 'Open roles' },
                { v: String(stats.companies || 0), l: 'Companies' },
                { v: String(meta.duplicates_removed ?? 0), l: 'Dupes removed' },
              ].map((s) => (
                <div key={s.l} style={{ background: '#0f1915', border: '1px solid #1b332a', borderRadius: 14, padding: '16px 14px' }}>
                  <div style={{ color: '#34d399', fontSize: 24, fontWeight: 800, marginBottom: 4 }}>{s.v}</div>
                  <div style={{ color: '#8fa79a', fontSize: 12, lineHeight: 1.4 }}>{s.l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section style={{ padding: '20px 0', position: 'sticky', top: 72, zIndex: 20, background: 'rgba(8,14,11,0.92)', backdropFilter: 'blur(10px)', borderBottom: '1px solid #13261d' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) repeat(3, minmax(0, 0.6fr))', gap: 12, alignItems: 'center' }}>
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setVisibleCount(12) }}
              placeholder="Search role, company, skill..."
              style={{ padding: '12px 14px', border: '1px solid #264235', borderRadius: 10, background: '#0f1915', color: '#edf6ef', fontSize: 14, minWidth: 0, width: '100%' }}
            />
            <select value={source} onChange={(e) => { setSource(e.target.value); setVisibleCount(12) }} style={{ padding: '12px 14px', border: '1px solid #264235', borderRadius: 10, background: '#0f1915', color: '#edf6ef', fontSize: 14, width: '100%' }}>
              {SOURCE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={sortBy} onChange={(e) => { setSortBy(e.target.value); setVisibleCount(12) }} style={{ padding: '12px 14px', border: '1px solid #264235', borderRadius: 10, background: '#0f1915', color: '#edf6ef', fontSize: 14, width: '100%' }}>
              {SORT_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <button
              onClick={() => { setRemoteOnly(v => !v); setVisibleCount(12) }}
              style={{ padding: '12px 14px', border: `1px solid ${remoteOnly ? '#34d399' : '#264235'}`, borderRadius: 10, background: remoteOnly ? 'rgba(52,211,153,0.12)' : '#0f1915', color: remoteOnly ? '#86efac' : '#edf6ef', fontSize: 14, fontWeight: 600, cursor: 'pointer', width: '100%' }}
            >
              {remoteOnly ? 'Remote only ✓' : 'Remote only'}
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginTop: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ color: '#7f968a', fontSize: 13 }}>
              {loading ? 'Loading jobs…' : `${total} roles found`}
              {meta.fetched_at ? <span> · updated {timeAgo(meta.fetched_at)}</span> : null}
              {meta.stale ? <span style={{ color: '#fbbf24' }}> · refreshing</span> : null}
            </div>
            <button onClick={() => fetchJobs({ refresh: true })} style={{ background: 'transparent', border: 'none', color: '#34d399', fontSize: 13, fontWeight: 600, cursor: 'pointer', padding: 0 }}>
              Refresh feed
            </button>
          </div>
        </div>
      </section>

      <main style={{ padding: '28px 0 72px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
          {error && (
            <div style={{ background: '#1a1412', border: '1px solid #5c2a2a', color: '#fca5a5', padding: '16px 18px', borderRadius: 14, marginBottom: 18 }}>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>Couldn't load jobs</div>
              <div style={{ fontSize: 14, color: '#f8caca' }}>{error}</div>
              <div style={{ fontSize: 13, color: '#d8b4b4', marginTop: 8 }}>Tip: start the backend on port 8000, then hit Refresh feed.</div>
            </div>
          )}

          {loading && jobs.length === 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} style={{ background: '#0f1915', border: '1px solid #1b332a', borderRadius: 16, padding: 20, minHeight: 170, opacity: 0.6 }}>
                  <div style={{ height: 10, width: 80, background: '#1a2f26', borderRadius: 999, marginBottom: 14 }} />
                  <div style={{ height: 16, width: '80%', background: '#1a2f26', borderRadius: 6, marginBottom: 10 }} />
                  <div style={{ height: 12, width: '55%', background: '#162822', borderRadius: 6 }} />
                </div>
              ))}
            </div>
          ) : null}

          {!loading && !error && jobs.length === 0 ? (
            <div style={{ background: '#0f1915', border: '1px solid #1b332a', borderRadius: 18, padding: '40px 24px', textAlign: 'center' }}>
              <div style={{ fontSize: 28, marginBottom: 10 }}>◎</div>
              <h2 style={{ margin: '0 0 8px', fontSize: 24 }}>No jobs found</h2>
              <p style={{ color: '#9ca3af', margin: '0 0 16px' }}>Try clearing filters or searching something broader.</p>
              <button onClick={() => { setQuery(''); setSource('All sources'); setSortBy('newest'); setRemoteOnly(false) }} style={{ padding: '10px 16px', background: '#34d399', color: '#052e1a', border: 'none', borderRadius: 999, fontWeight: 700, cursor: 'pointer' }}>Clear filters</button>
            </div>
          ) : null}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 }}>
            {visibleJobs.map((job, idx) => {
              const href = job.apply_url || job.source_url || '#'
              const domain = hostFromUrl(job.apply_url || job.source_url)
              return (
                <article
                  key={job.id}
                  data-rv
                  style={{
                    background: 'linear-gradient(180deg, #101a16 0%, #0d1613 100%)',
                    border: '1px solid #1d352b',
                    borderRadius: 18,
                    padding: 20,
                    display: 'flex',
                    flexDirection: 'column',
                    minHeight: 210,
                    transition: 'transform 180ms ease, border-color 180ms ease',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.borderColor = '#2f6b52' }}
                  onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = '#1d352b' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start', marginBottom: 12 }}>
                    <span style={{ color: '#6ee7b7', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em', padding: '6px 10px', background: 'rgba(52,211,153,0.08)', borderRadius: 999, border: '1px solid rgba(52,211,153,0.14)' }}>
                      {job.source}
                    </span>
                    <span style={{ color: '#7f968a', fontSize: 12, whiteSpace: 'nowrap' }}>{timeAgo(job.posted_at)}</span>
                  </div>

                  <h3 style={{ margin: '0 0 8px', fontSize: 20, lineHeight: 1.3, fontWeight: 700, letterSpacing: '-0.01em' }}>
                    {job.title}
                  </h3>
                  <p style={{ margin: '0 0 10px', color: '#cbd5e1', fontSize: 14 }}>
                    {job.company || 'Unknown company'}
                  </p>
                  <p style={{ margin: '0 0 14px', color: '#86a094', fontSize: 13, lineHeight: 1.6 }}>
                    {[job.location || (job.remote ? 'Remote' : null), job.job_type, job.experience].filter(Boolean).join(' · ') || 'Remote'}
                  </p>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16, minHeight: 28 }}>
                    {job.remote ? <span style={{ fontSize: 11, padding: '5px 9px', borderRadius: 999, background: '#132a20', color: '#a7f3d0', border: '1px solid #1f4a38' }}>Remote</span> : null}
                    {job.category ? <span style={{ fontSize: 11, padding: '5px 9px', borderRadius: 999, background: '#111a17', color: '#9fb3a8', border: '1px solid #22362d' }}>{job.category}</span> : null}
                    {(job.source_tags || []).slice(0, 2).map((t) => (
                      <span key={t} style={{ fontSize: 11, padding: '5px 9px', borderRadius: 999, background: '#111a17', color: '#9fb3a8', border: '1px solid #22362d' }}>{t}</span>
                    ))}
                  </div>

                  <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
                    <span style={{ color: '#6f857a', fontSize: 12 }}>{domain || 'Source link'}</span>
                    <a
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 38, padding: '0 14px', borderRadius: 999, background: '#34d399', color: '#052e1a', fontWeight: 700, textDecoration: 'none', fontSize: 13 }}
                    >
                      Apply ↗
                    </a>
                  </div>
                </article>
              )
            })}
          </div>

          {!loading && visibleJobs.length < jobs.length && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 28 }}>
              <button
                onClick={() => setVisibleCount(c => c + 12)}
                style={{ padding: '12px 20px', borderRadius: 999, border: '1px solid #294235', background: '#0f1915', color: '#edf6ef', fontWeight: 700, cursor: 'pointer' }}
              >
                Show more roles
              </button>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
