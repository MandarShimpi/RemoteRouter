import { useMemo, useRef, useState } from 'react'

type Job = {
  id: string
  title: string
  company: string
  location: string | null
  remote: boolean | null
  apply_url: string | null
  source_url: string | null
  source: string
  job_type: string | null
  experience: string | null
  source_tags?: string[]
  description_text?: string | null
}

type JobsResponse = { jobs: Job[] }
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

const STOP = new Set(['and','the','for','with','you','your','our','are','that','this','from','have','has','will','job','role','work','team','years','year','experience','skills','skill','using','use','ability','knowledge','strong','plus','including','such','into','about','more','than','also','able','not','but','per','all','any','can','who','what','where','when','their','they','them','she','him','his','her','its','we','us','inc','ltd','llc','company','remote','full','time','part','contract','apply','resume','cv','email','phone','address','name','summary','objective','education','university','college','bachelor','master','degree','project','projects','worked','working','developer','engineer','engineering','page','pages','true','false','type','font','document','section','profile','contact','linkedin','github','mailto','https','http','www','com'])

function extractKeywords(text: string): string[] {
  const lower = text.toLowerCase()
  const words = (lower.match(/[a-z][a-z+#.\-]{1,}/g) || []).map(w => w.toLowerCase().replace(/^[^a-z0-9+#.]+|[^a-z0-9+#.]+$/g, '')).filter(w => w.length >= 2 && !STOP.has(w) && !/^\d+$/.test(w))
  const counts = new Map<string, number>()
  for (const w of words) counts.set(w, (counts.get(w) || 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).map(([w]) => w).slice(0, 12)
}

function matchedReasons(job: Job, tokens: string[]) {
  const title = (job.title || '').toLowerCase()
  const tags = (job.source_tags || []).join(' ').toLowerCase()
  const company = (job.company || '').toLowerCase()
  const desc = (job.description_text || '').toLowerCase()
  const hits: { token: string; where: string }[] = []
  for (const t of tokens) {
    const tok = t.toLowerCase()
    if (!tok) continue
    if (title.includes(tok)) hits.push({ token: t, where: 'title' })
    else if (tags.includes(tok)) hits.push({ token: t, where: 'tags' })
    else if (company.includes(tok)) hits.push({ token: t, where: 'company' })
    else if (desc.includes(tok)) hits.push({ token: t, where: 'description' })
  }
  // unique by token
  const seen = new Set<string>()
  return hits.filter(h => { const k = h.token.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true }).slice(0, 5)
}

export const ResumeDrop = () => {
  const [file, setFile] = useState<File | null>(null)
  const [rawText, setRawText] = useState('')
  const [keywords, setKeywords] = useState('')
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'reading' | 'matching' | 'done' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [matches, setMatches] = useState<Job[]>([])
  const [dragOver, setDragOver] = useState(false)
  const [remoteOnly, setRemoteOnly] = useState(false)
  const [source, setSource] = useState('All sources')
  const [lastQueryTokens, setLastQueryTokens] = useState<string[]>([])
  const workerRef = useRef<Worker | null>(null)

  const suggested = useMemo(() => extractKeywords(rawText), [rawText])

  const handleFile = async (f: File | null) => {
    if (!f) return
    if (f.size > 8_000_000) {
      setFile(f)
      setError('This file is too large to parse in-browser. Please use a smaller PDF/DOCX/TXT or paste your resume text below.')
      setStatus('idle')
      return
    }
    setFile(f)
    setError(null)
    setNote(null)
    setMatches([])
    setStatus('reading')
    try {
      const buffer = await f.arrayBuffer()
      const result: { ok: boolean; text?: string; keywords?: string[]; note?: string; error?: string } = await new Promise((resolve, reject) => {
        const w = new Worker(new URL('./resumeParse.worker.js', import.meta.url), { type: 'module' })
        workerRef.current?.terminate()
        workerRef.current = w
        const timer = setTimeout(() => { w.terminate(); reject(new Error('Parsing took too long. Try a smaller file or paste your resume text.')) }, 20000)
        w.onmessage = (e) => { clearTimeout(timer); w.terminate(); workerRef.current = null; resolve(e.data) }
        w.onerror = () => { clearTimeout(timer); w.terminate(); workerRef.current = null; reject(new Error('Could not parse this file in the background.')) }
        w.postMessage({ name: f.name, buffer }, [buffer])
      })
      if (!result.ok) throw new Error(result.error || 'Parse failed')
      const text = result.text || ''
      const kws = result.keywords || []
      setRawText(text)
      if (kws.length > 0) setKeywords(kws.slice(0, 6).join(' '))
      setNote(result.note || null)
      setStatus('idle')
      if (kws.length === 0) {
        setNote('I could not detect clear keywords from this file. Type your target role or skills below (for example: "react typescript frontend").')
      }
    } catch (err: any) {
      setError(err?.message || 'Could not read this file. Try a TXT/PDF/DOCX or type your skills below.')
      setStatus('idle')
    }
  }

  const onMatch = async () => {
    const q = (keywords.trim() || suggested.slice(0, 5).join(' ')).trim()
    if (!q) {
      setError('Add a resume file or type a target role / skills to match against (e.g. "react frontend", "python backend").')
      return
    }
    const tokens = q.split(/\s+/).filter(Boolean).slice(0, 6)
    const query = tokens.join(' ')
    setLastQueryTokens(tokens)
    setStatus('matching')
    setError(null)
    try {
      const params = new URLSearchParams({ query, match: 'any', sort_by: 'relevance', limit: '10' })
      if (remoteOnly) params.set('remote', 'true')
      if (source !== 'All sources') params.set('source', source)
      const res = await fetch(`${API_URL}/jobs?${params.toString()}`)
      if (!res.ok) throw new Error(`API ${res.status}`)
      const data: JobsResponse = await res.json()
      const list = data.jobs || []
      setMatches(list)
      setStatus('done')
      if (list.length === 0) setError('No close matches found. Try broader keywords (e.g. "frontend", "python", "designer") or turn off filters.')
    } catch (e: any) {
      setStatus('error')
      setError(e?.name === 'TypeError'
        ? 'Could not reach the job API. Start the backend, then try again. Your file stayed local.'
        : `Something went wrong while matching (${e?.message || 'unknown error'}).`)
    }
  }

  return (
    <section id="match" style={{ background: '#0a120f', padding: '72px 0', color: '#edf6ef', borderTop: '1px solid #13261d', borderBottom: '1px solid #13261d' }}>
      <div data-rv style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 32, alignItems: 'start' }}>
          <div>
            <p style={{ color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.14em', fontSize: 12, marginBottom: 12 }}>Match me</p>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 44px)', lineHeight: 1.1, margin: '0 0 16px', fontWeight: 700 }}>Drop your resume. Get a routed shortlist.</h2>
            <p style={{ color: '#9ca3af', lineHeight: 1.8, marginBottom: 20, maxWidth: 500 }}>
              Add your resume and we’ll pull out the key skills, then rank the live catalog against them to hand you a shortlist of openings that fit.
            </p>
            <div style={{ display: 'grid', gap: 10 }}>
              {['Parsed locally in your browser', 'Ranked against the live catalog', 'Your file never leaves the page'].map((t) => (
                <div key={t} style={{ display: 'flex', gap: 10, color: '#cbd5e1' }}><span style={{ color: '#34d399' }}>✓</span><span>{t}</span></div>
              ))}
            </div>
            {file && (
              <div style={{ marginTop: 22, padding: '14px 16px', background: '#0f1915', border: '1px solid #1b332a', borderRadius: 14 }}>
                <div style={{ color: '#6ee7b7', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>Loaded file</div>
                <div style={{ fontWeight: 600, color: '#edf6ef', wordBreak: 'break-word' }}>{file.name}</div>
                <div style={{ color: '#86a094', fontSize: 12, marginTop: 4 }}>{(file.size / 1024).toFixed(1)} KB · {status === 'reading' ? 'reading…' : 'ready to match'}</div>
              </div>
            )}
            {suggested.length > 0 && (
              <div style={{ marginTop: 18 }}>
                <div style={{ color: '#9fb3a8', fontSize: 12, marginBottom: 8, fontWeight: 600 }}>Detected keywords (click to use)</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {suggested.slice(0, 10).map((s) => (
                    <button key={s} type="button" onClick={() => setKeywords((prev) => { const parts = prev.split(/\s+/).filter(Boolean); if (parts.includes(s)) return prev; return [...parts, s].slice(0, 8).join(' ') })} style={{ fontSize: 11, padding: '6px 10px', borderRadius: 999, background: keywords.toLowerCase().split(/\s+/).includes(s.toLowerCase()) ? 'rgba(52,211,153,0.16)' : '#132a20', color: '#a7f3d0', border: '1px solid #1f4a38', cursor: 'pointer' }}>{s}</button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div style={{ background: '#0f1915', border: '1px solid #1b332a', borderRadius: 20, padding: 24 }}>
            <label onDragOver={(e) => { e.preventDefault(); setDragOver(true) }} onDragLeave={() => setDragOver(false)} onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files?.[0] || null) }} style={{ display: 'block', border: `1px dashed ${dragOver ? '#34d399' : '#2f5a45'}`, borderRadius: 16, padding: '28px 20px', textAlign: 'center', cursor: 'pointer', background: dragOver ? 'rgba(52,211,153,0.1)' : 'rgba(52,211,153,0.04)', marginBottom: 16, transition: 'all 160ms ease' }}>
              <input type="file" accept=".pdf,.doc,.docx,.txt,.md,.csv" style={{ display: 'none' }} onClick={(e) => { (e.currentTarget as HTMLInputElement).value = '' }} onChange={(e) => handleFile(e.target.files?.[0] || null)} />
              <div style={{ fontSize: 28, marginBottom: 8, color: '#34d399' }}>{file ? '✓' : '↑'}</div>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>{file ? file.name : 'Drop your resume here'}</div>
              <div style={{ color: '#86a094', fontSize: 13 }}>{file ? 'Click to replace · PDF, DOC, DOCX or TXT' : 'or click to browse · PDF, DOC, DOCX or TXT'}</div>
            </label>

            <div style={{ marginBottom: 12 }}>
              <label htmlFor="match-keywords" style={{ display: 'block', color: '#9fb3a8', fontSize: 12, marginBottom: 6, fontWeight: 600 }}>Target role / skills (used for matching)</label>
              <input id="match-keywords" value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="e.g. frontend react typescript" style={{ width: '100%', padding: '12px 14px', border: '1px solid #264235', borderRadius: 10, background: '#08110d', color: '#edf6ef', fontSize: 14, boxSizing: 'border-box' }} />
              <div style={{ marginTop: 8, color: '#6f857a', fontSize: 12, lineHeight: 1.6 }}>Tip: use 2–6 keywords (role + main skills) for the best results.</div>
              <details style={{ marginTop: 10 }}>
                <summary style={{ color: '#86a094', fontSize: 12, cursor: 'pointer', userSelect: 'none' }}>Paste resume text instead</summary>
                <textarea placeholder="Paste your resume text here..." rows={5} onChange={(e) => { const text = e.target.value; setRawText(text); const kws = extractKeywords(text); if (kws.length > 0) setKeywords(kws.slice(0, 6).join(' ')) }} style={{ marginTop: 10, width: '100%', padding: '12px 14px', border: '1px solid #264235', borderRadius: 10, background: '#08110d', color: '#edf6ef', fontSize: 13, boxSizing: 'border-box', resize: 'vertical', fontFamily: 'inherit' }} />
              </details>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
              <select value={source} onChange={(e) => setSource(e.target.value)} style={{ padding: '12px 14px', border: '1px solid #264235', borderRadius: 10, background: '#08110d', color: '#edf6ef', fontSize: 13 }}>
                {['All sources','Jobicy','RemoteOK','We Work Remotely','Arbeitnow'].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <button type="button" onClick={() => setRemoteOnly(v => !v)} style={{ padding: '12px 14px', border: `1px solid ${remoteOnly ? '#34d399' : '#264235'}`, borderRadius: 10, background: remoteOnly ? 'rgba(52,211,153,0.12)' : '#08110d', color: remoteOnly ? '#86efac' : '#edf6ef', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                {remoteOnly ? 'Remote only ✓' : 'Remote only'}
              </button>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com (optional)" style={{ flex: '1 1 180px', padding: '12px 14px', border: '1px solid #264235', borderRadius: 10, background: '#08110d', color: '#edf6ef', fontSize: 14 }} />
              <button onClick={onMatch} disabled={status === 'reading' || status === 'matching'} style={{ padding: '12px 18px', background: '#34d399', color: '#052e1a', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: status === 'reading' || status === 'matching' ? 'wait' : 'pointer', opacity: status === 'reading' || status === 'matching' ? 0.75 : 1 }}>
                {status === 'matching' ? 'Matching…' : 'Match me'}
              </button>
            </div>

            {note && <p style={{ color: '#86a094', fontSize: 12, lineHeight: 1.7, margin: '14px 0 0' }}>{note}</p>}
            {error && <p style={{ color: '#fbbf24', fontSize: 12, lineHeight: 1.7, margin: '14px 0 0' }}>{error}</p>}
            <p style={{ color: '#7f968a', fontSize: 12, lineHeight: 1.7, margin: '14px 0 0' }}>
              Your file is read locally to pick out keywords. Matching runs against the live catalog.
            </p>
          </div>
        </div>

        {(status === 'done' || matches.length > 0) && (
          <div style={{ marginTop: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', marginBottom: 14, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Your shortlist</h3>
              <span style={{ color: '#86a094', fontSize: 13 }}>{matches.length} match{matches.length === 1 ? '' : 'es'}{keywords.trim() ? ` for "${keywords.trim()}"` : ''}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
              {matches.map((job) => {
                const href = job.apply_url || job.source_url || '#'
                const reasons = matchedReasons(job, lastQueryTokens)
                return (
                  <a key={job.id} href={href} target="_blank" rel="noreferrer" style={{ textDecoration: 'none', color: 'inherit', background: '#101a16', border: '1px solid #1d352b', borderRadius: 16, padding: 18, display: 'block' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start', marginBottom: 8 }}>
                      <div style={{ color: '#6ee7b7', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{job.source}</div>
                      {reasons.length > 0 && <div style={{ color: '#a7f3d0', fontSize: 11, fontWeight: 700 }}>{reasons.length} match{reasons.length === 1 ? '' : 'es'}</div>}
                    </div>
                    <div style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.3, marginBottom: 6, color: '#edf6ef' }}>{job.title}</div>
                    <div style={{ color: '#9ca3af', fontSize: 13, marginBottom: 10 }}>{job.company}</div>
                    <div style={{ color: '#86a094', fontSize: 12, marginBottom: reasons.length ? 10 : 0 }}>{[job.location || (job.remote ? 'Remote' : null), job.job_type].filter(Boolean).join(' · ') || 'Remote'}</div>
                    {reasons.length > 0 && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {reasons.map(r => (
                          <span key={r.token} title={`Matched in ${r.where}`} style={{ fontSize: 10, padding: '4px 8px', borderRadius: 999, background: 'rgba(52,211,153,0.08)', color: '#a7f3d0', border: '1px solid rgba(52,211,153,0.16)' }}>
                            {r.token}
                          </span>
                        ))}
                      </div>
                    )}
                  </a>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
