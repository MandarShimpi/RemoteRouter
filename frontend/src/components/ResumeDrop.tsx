import { useMemo, useState } from 'react'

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
}

type JobsResponse = { jobs: Job[] }

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

const STOP = new Set([
  'and','the','for','with','you','your','our','are','that','this','from','have','has','will','job','role','work',
  'team','years','year','experience','skills','skill','using','use','ability','knowledge','strong','plus','including',
  'such','into','about','more','than','also','able','not','but','per','all','any','can','who','what','where','when',
  'their','they','them','she','him','his','her','its','we','us','inc','ltd','llc','company','remote','full','time',
  'part','contract','apply','resume','cv','email','phone','address','name','summary','objective','education','university',
  'college','bachelor','master','degree','project','projects','worked','working','developer','engineer','engineering',
  'page','pages','true','false','type','font','xref','startxref','trailer','stream','endstream','obj','endobj',
  'length','width','height','media','resources','contents','parent','kids','count','procset','text','image',
  'document','section','profile','contact','linkedin','github','mailto','https','http','www','com',
  // PDF internal tokens / junk
  'flatedecode','filter','decode','decodeparms','predictor','columns','colors','bitspercomponent','device','rgb',
  'cmap','cmapname','cid','cidinit','begincmap','endcmap','begincodespacerange','endcodespacerange',
  'beginbfchar','endbfchar','beginbfrange','endbfrange','adobe','identity','registry','ordering','supplement',
  'defineresource','fontname','fontbbox','italicangle','ascent','descent','capheight','stemv','flags',
  'fontdescriptor','basefont','subtype','type0','type1','truetype','opentype','embedded','encoding','differences',
  'firstchar','lastchar','widths','fontmatrix','charprocs','bbox','glyph','gids','cidtogidmap',
  'catalog','pages','viewerpreferences','annots','structparents','group','transparency','extgstate',
  'colorspace','pattern','shading','xobject','procsets','pdf','xml','xmlns','version','newline','re','obj','ref',
  'null','array','dict','begin','end','q','cm','bt','et','td','tm','tj','rg','sc','n','cs','gs','w','re','ri','run'
])

const TECH_HINTS = [
  'react','typescript','javascript','node','nodejs','nextjs','next','vue','angular','svelte',
  'python','django','flask','fastapi','java','spring','kotlin','go','golang','rust','ruby','rails','php','laravel',
  'c++','c#','dotnet','.net','swift','scala',
  'sql','postgres','postgresql','mysql','mongodb','redis','elasticsearch','graphql','rest','api',
  'aws','gcp','azure','docker','kubernetes','terraform','linux','ci','cd','devops','sre',
  'html','css','tailwind','sass','figma','ui','ux','design',
  'machine','learning','ml','ai','data','analytics','pandas','numpy','pytorch','tensorflow',
  'mobile','android','ios','flutter','reactnative',
  'testing','jest','cypress','playwright','qa','security','blockchain','solidity'
]

function normalizeToken(w: string) {
  return w.toLowerCase().replace(/^[^a-z0-9+#.]+|[^a-z0-9+#.]+$/g, '')
}

function extractKeywords(text: string): string[] {
  const lower = text.toLowerCase()
  const words = (lower.match(/[a-z][a-z+#.\-]{1,}/g) || [])
    .map(normalizeToken)
    .filter(w => w.length >= 2 && !STOP.has(w) && !/^\d+$/.test(w))

  const counts = new Map<string, number>()
  for (const w of words) counts.set(w, (counts.get(w) || 0) + 1)

  // Boost known tech terms that appear in the text.
  for (const hint of TECH_HINTS) {
    const re = new RegExp(`(^|[^a-z0-9])${hint.replace(/[.+#]/g, '\\$&')}([^a-z0-9]|$)`, 'i')
    if (re.test(lower)) counts.set(hint, (counts.get(hint) || 0) + 6)
  }

  // Also pick up multi-word-ish common phrases by checking presence.
  const phrases = ['full stack', 'front end', 'back end', 'data engineer', 'data scientist', 'product designer', 'project manager']
  for (const p of phrases) {
    if (lower.includes(p)) {
      for (const part of p.split(' ')) if (!STOP.has(part)) counts.set(part, (counts.get(part) || 0) + 4)
    }
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .map(([w]) => w)
    .slice(0, 10)
}

function decodePdfTextBytes(s: string) {
  // handle common PDF escape sequences
  return s
    .replace(/\\n/g, ' ')
    .replace(/\\r/g, ' ')
    .replace(/\\t/g, ' ')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\')
    .replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)))
}

async function inflatePdfStream(data: Uint8Array): Promise<string | null> {
  if (typeof DecompressionStream === 'undefined') return null
  // Try zlib-wrapped deflate first (most common for PDF FlateDecode), then raw deflate.
  for (const fmt of ['deflate', 'deflate-raw'] as const) {
    try {
      const ds = new DecompressionStream(fmt)
      const stream = new Blob([data as unknown as BlobPart]).stream().pipeThrough(ds)
      const buf = await new Response(stream).arrayBuffer()
      // Cap decompressed size to avoid memory blowups
      const slice = buf.byteLength > 2_000_000 ? buf.slice(0, 2_000_000) : buf
      return new TextDecoder('latin1', { fatal: false }).decode(slice)
    } catch {
      // try next
    }
  }
  return null
}

function extractTextFromPdfString(latin: string): string[] {
  const chunks: string[] = []
  const max = 120000 // cap per source to keep UI responsive
  const src = latin.length > max ? latin.slice(0, max) : latin

  // TJ arrays: [(Hello) -200 (World)] TJ
  const tjArrayRe = /\[((?:\([^()\\]*(?:\\.[^()\\]*)*\)|<[^>]*>|\s|-?\d+\.?\d*)*)\]\s*TJ/g
  let m: RegExpExecArray | null
  while ((m = tjArrayRe.exec(src)) !== null) {
    const inner = m[1]
    if (!inner) continue
    const strRe = /\(([^()\\]*(?:\\.[^()\\]*)*)\)|<([0-9A-Fa-f]+)>/g
    let sm: RegExpExecArray | null
    let part = ''
    while ((sm = strRe.exec(inner)) !== null) {
      if (sm[1] != null) part += decodePdfTextBytes(sm[1])
      else if (sm[2]) {
        const hex = sm[2].replace(/\s+/g, '')
        if (hex.length > 400) continue
        if (hex.length % 4 === 0 && hex.length > 8) {
          for (let i = 0; i + 3 < hex.length; i += 4) {
            const code = parseInt(hex.slice(i, i + 4), 16)
            if (code >= 32 && code <= 126) part += String.fromCharCode(code)
            else if (code === 10 || code === 13 || code === 9) part += ' '
          }
        } else {
          for (let i = 0; i + 1 < hex.length; i += 2) {
            const code = parseInt(hex.slice(i, i + 2), 16)
            if (code >= 32 && code <= 126) part += String.fromCharCode(code)
            else if (code === 10 || code === 13 || code === 9) part += ' '
          }
        }
      }
      if (part.length > 2000) break
    }
    const cleaned = part.replace(/\s+/g, ' ').trim()
    if (cleaned) chunks.push(cleaned)
    if (chunks.length > 2000) break
  }

  // Simple Tj strings: (Hello World) Tj
  const tjRe = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g
  while ((m = tjRe.exec(src)) !== null) {
    const t = decodePdfTextBytes(m[1]).replace(/\s+/g, ' ').trim()
    if (t) chunks.push(t)
    if (chunks.length > 2500) break
  }

  // Hex Tj
  const hexTjRe = /<([0-9A-Fa-f\s]+)>\s*Tj/g
  while ((m = hexTjRe.exec(src)) !== null) {
    const hex = m[1].replace(/\s+/g, '')
    if (hex.length > 400) continue
    let out = ''
    if (hex.length % 4 === 0 && hex.length > 8) {
      for (let i = 0; i + 3 < hex.length; i += 4) {
        const code = parseInt(hex.slice(i, i + 4), 16)
        if (code >= 32 && code <= 126) out += String.fromCharCode(code)
      }
    } else {
      for (let i = 0; i + 1 < hex.length; i += 2) {
        const code = parseInt(hex.slice(i, i + 2), 16)
        if (code >= 32 && code <= 126) out += String.fromCharCode(code)
      }
    }
    const cleaned = out.replace(/\s+/g, ' ').trim()
    if (cleaned) chunks.push(cleaned)
    if (chunks.length > 3000) break
  }

  return chunks
}

async function extractTextFromPdfBytes(bytes: Uint8Array): Promise<string> {
  // Cap input size (resumes shouldn't be huge; avoids freezing on large PDFs)
  const maxBytes = 6_000_000
  const data = bytes.length > maxBytes ? bytes.slice(0, maxBytes) : bytes
  const latin = new TextDecoder('latin1', { fatal: false }).decode(data)
  const sources: string[] = []

  // Prefer decompressed FlateDecode content streams.
  const streamRe = /<<([^<>]{0,1200})>>\s*stream(?:\r\n|\n|\r)/g
  let sm: RegExpExecArray | null
  let streamCount = 0
  while ((sm = streamRe.exec(latin)) !== null) {
    const dict = sm[1] || ''
    if (!/FlateDecode/i.test(dict)) continue
    const start = sm.index + sm[0].length
    const end = latin.indexOf('endstream', start)
    if (end < 0 || end <= start) continue
    let dataEnd = end
    if (dataEnd > start && latin[dataEnd - 1] === '\n') dataEnd--
    if (dataEnd > start && latin[dataEnd - 1] === '\r') dataEnd--
    const raw = data.slice(start, dataEnd)
    if (raw.length < 8) continue
    // skip very large streams (usually images)
    if (raw.length > 1_500_000) continue
    const inflated = await inflatePdfStream(raw)
    if (inflated && inflated.length > 0) {
      // Only keep streams that look like text content (have text operators)
      if (/Tj|TJ|Tm|Td|Tf|BT|ET/.test(inflated)) sources.push(inflated)
    }
    streamCount++
    if (streamCount >= 40) break
  }

  // Also scan raw (uncompressed PDFs)
  sources.push(latin.length > 300000 ? latin.slice(0, 300000) : latin)

  const chunks: string[] = []
  for (const src of sources) {
    chunks.push(...extractTextFromPdfString(src))
    if (chunks.join(' ').length > 30000) break
  }

  let joined = chunks.join(' ').replace(/\s{2,}/g, ' ').trim()

  // Remove obvious PDF-noise tokens if they slipped through
  joined = joined
    .replace(/\b(obj|endobj|stream|endstream|xref|trailer|startxref|FlateDecode|Filter|Length|Type|Font|Page|Parent|Resources|Contents|MediaBox|CropBox|ProcSet|CIDToGIDMap|ToUnicode|FontDescriptor|BaseFont)\b/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()

  if (joined.length > 40) return joined.slice(0, 20000)

  // Last-resort fallback: only from decompressed text-like sources, not raw PDF bytes.
  const textish = sources.filter(s => /Tj|TJ|Tm|Td/.test(s)).slice(0, 10)
  const fallback: string[] = []
  for (const src of textish) {
    const cleaned = src
      .replace(/<<[^<>]{0,500}>>/g, ' ')
      .replace(/\\[nrt()\\]/g, ' ')
      .replace(/[^A-Za-z0-9@._+\-/# ]+/g, ' ')
      .replace(/\s{2,}/g, ' ')
    const runs = cleaned.match(/[A-Za-z][A-Za-z0-9@._+\-/#]{2,}/g) || []
    for (const r of runs) {
      const t = r.trim()
      if (t.length < 3 || t.length > 40) continue
      if (STOP.has(t.toLowerCase())) continue
      fallback.push(t)
      if (fallback.length > 800) break
    }
    if (fallback.length > 800) break
  }
  return fallback.join(' ').replace(/\s{2,}/g, ' ').trim().slice(0, 12000)
}

async function extractTextFromDocx(bytes: Uint8Array): Promise<string> {
  // DOCX is a ZIP. Try to use DecompressionStream to inflate document.xml if stored deflated.
  // Minimal ZIP scan: find local file headers and extract word/document.xml.
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const decoder = new TextDecoder('utf-8', { fatal: false })
  const readStr = (off: number, len: number) => decoder.decode(bytes.slice(off, off + len))

  let docXml = ''
  for (let i = 0; i < bytes.length - 30; i++) {
    if (view.getUint32(i, true) !== 0x04034b50) continue // local file header
    const method = view.getUint16(i + 8, true)
    const compSize = view.getUint32(i + 18, true)
    const nameLen = view.getUint16(i + 26, true)
    const extraLen = view.getUint16(i + 28, true)
    const name = readStr(i + 30, nameLen)
    const dataStart = i + 30 + nameLen + extraLen
    const data = bytes.slice(dataStart, dataStart + compSize)
    if (name === 'word/document.xml') {
      if (method === 0) {
        docXml = decoder.decode(data)
      } else if (method === 8 && typeof DecompressionStream !== 'undefined') {
        try {
          const ds = new DecompressionStream('deflate-raw')
          const stream = new Blob([data as unknown as BlobPart]).stream().pipeThrough(ds)
          docXml = await new Response(stream).text()
        } catch {
          // fallback below
        }
      }
      break
    }
  }

  if (docXml) {
    // Pull text from <w:t> tags
    const texts: string[] = []
    const re = /<w:t[^>]*>([\s\S]*?)<\/w:t>/g
    let tm: RegExpExecArray | null
    while ((tm = re.exec(docXml)) !== null) texts.push(tm[1])
    const out = texts.join(' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#\d+;/g, ' ').replace(/\s{2,}/g, ' ').trim()
    if (out.length > 20) return out
  }

  // Fallback: readable runs
  const latin = new TextDecoder('latin1', { fatal: false }).decode(bytes)
  const runs = latin.match(/[A-Za-z][A-Za-z0-9@._+\-/# ]{3,}/g) || []
  return runs.join(' ').replace(/\s{2,}/g, ' ').trim().slice(0, 12000)
}

async function readFileText(file: File): Promise<{ text: string; note?: string }> {
  const name = file.name.toLowerCase()
  if (name.endsWith('.txt') || name.endsWith('.md') || name.endsWith('.csv')) {
    return { text: await file.text() }
  }

  const buf = await file.arrayBuffer()
  const bytes = new Uint8Array(buf)

  if (name.endsWith('.pdf')) {
    const text = await extractTextFromPdfBytes(bytes)
    if (text.length < 40) {
      return { text, note: 'This PDF could not be fully read in-browser (it may be scanned/image-based). Type your target role or skills below, or paste resume text.' }
    }
    return { text }
  }

  if (name.endsWith('.docx')) {
    const text = await extractTextFromDocx(bytes)
    if (text.length < 40) {
      return { text, note: 'This DOCX was hard to read automatically. Add your target role/skills below for the best match.' }
    }
    return { text }
  }

  if (name.endsWith('.doc')) {
    const latin = Array.from(bytes).map(b => (b >= 32 && b <= 126) || b === 10 || b === 13 ? String.fromCharCode(b) : ' ').join('')
    const runs = latin.match(/[A-Za-z][A-Za-z0-9@._+\-/# ]{3,}/g) || []
    const text = runs.join(' ').replace(/\s{2,}/g, ' ').trim()
    return { text, note: text.length < 40 ? 'Legacy .doc files are hard to parse in-browser. For best results use PDF/DOCX/TXT or type skills below.' : undefined }
  }

  return { text: await file.text().catch(() => '') }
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
      // let the UI paint the "reading..." state before heavy parsing
      await new Promise((r) => setTimeout(r, 40))
      const { text, note: n } = await readFileText(f)
      const nameHints = f.name.replace(/\.[^.]+$/, ' ').replace(/[_\-]+/g, ' ')
      const combined = `${text}\n${nameHints}`
      setRawText(combined)
      const kws = extractKeywords(combined)
      // Always auto-fill with detected keywords (user can edit).
      if (kws.length > 0) setKeywords(kws.slice(0, 5).join(' '))
      setNote(n || null)
      setStatus('idle')
      if (kws.length === 0) {
        setNote('I could not detect clear keywords from this file. Type your target role or skills below (for example: "react typescript frontend").')
      }
    } catch {
      setError('Could not read this file. Try a TXT/PDF/DOCX or type your skills below.')
      setStatus('idle')
    }
  }

  const onMatch = async () => {
    const q = (keywords.trim() || suggested.slice(0, 5).join(' ')).trim()
    if (!q) {
      setError('Add a resume file or type a target role / skills to match against (e.g. "react frontend", "python backend").')
      return
    }
    // Use top tokens; "any" match + relevance ranking finds best overlaps.
    const tokens = q.split(/\s+/).filter(Boolean).slice(0, 6)
    const query = tokens.join(' ')
    setStatus('matching')
    setError(null)
    try {
      const params = new URLSearchParams({ query, match: 'any', sort_by: 'relevance', limit: '8' })
      const res = await fetch(`${API_URL}/jobs?${params.toString()}`)
      if (!res.ok) throw new Error(`API ${res.status}`)
      const data: JobsResponse = await res.json()
      const list = data.jobs || []
      setMatches(list)
      setStatus('done')
      if (list.length === 0) setError('No close matches found. Try broader keywords (e.g. "frontend", "python", "designer").')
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
                  {suggested.slice(0, 8).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setKeywords((prev) => {
                        const parts = prev.split(/\s+/).filter(Boolean)
                        if (parts.includes(s)) return prev
                        return [...parts, s].slice(0, 8).join(' ')
                      })}
                      style={{ fontSize: 11, padding: '6px 10px', borderRadius: 999, background: keywords.includes(s) ? 'rgba(52,211,153,0.16)' : '#132a20', color: '#a7f3d0', border: '1px solid #1f4a38', cursor: 'pointer' }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div style={{ background: '#0f1915', border: '1px solid #1b332a', borderRadius: 20, padding: 24 }}>
            <label
              onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files?.[0] || null) }}
              style={{ display: 'block', border: `1px dashed ${dragOver ? '#34d399' : '#2f5a45'}`, borderRadius: 16, padding: '28px 20px', textAlign: 'center', cursor: 'pointer', background: dragOver ? 'rgba(52,211,153,0.1)' : 'rgba(52,211,153,0.04)', marginBottom: 16, transition: 'all 160ms ease' }}
            >
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt,.md,.csv"
                style={{ display: 'none' }}
                onClick={(e) => { (e.currentTarget as HTMLInputElement).value = '' }}
                onChange={(e) => handleFile(e.target.files?.[0] || null)}
              />
              <div style={{ fontSize: 28, marginBottom: 8, color: '#34d399' }}>{file ? '✓' : '↑'}</div>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>{file ? file.name : 'Drop your resume here'}</div>
              <div style={{ color: '#86a094', fontSize: 13 }}>{file ? 'Click to replace · PDF, DOC, DOCX or TXT' : 'or click to browse · PDF, DOC, DOCX or TXT'}</div>
            </label>

            <div style={{ marginBottom: 12 }}>
              <label htmlFor="match-keywords" style={{ display: 'block', color: '#9fb3a8', fontSize: 12, marginBottom: 6, fontWeight: 600 }}>Target role / skills (used for matching)</label>
              <input
                id="match-keywords"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="e.g. frontend react typescript"
                style={{ width: '100%', padding: '12px 14px', border: '1px solid #264235', borderRadius: 10, background: '#08110d', color: '#edf6ef', fontSize: 14, boxSizing: 'border-box' }}
              />
              <div style={{ marginTop: 8, color: '#6f857a', fontSize: 12, lineHeight: 1.6 }}>
                Tip: use 2–5 keywords (role + main skills) for the best results.
              </div>
              <details style={{ marginTop: 10 }}>
                <summary style={{ color: '#86a094', fontSize: 12, cursor: 'pointer', userSelect: 'none' }}>Paste resume text instead</summary>
                <textarea
                  placeholder="Paste your resume text here..."
                  rows={5}
                  onChange={(e) => {
                    const text = e.target.value
                    setRawText(text)
                    const kws = extractKeywords(text)
                    if (kws.length > 0) setKeywords(kws.slice(0, 5).join(' '))
                  }}
                  style={{ marginTop: 10, width: '100%', padding: '12px 14px', border: '1px solid #264235', borderRadius: 10, background: '#08110d', color: '#edf6ef', fontSize: 13, boxSizing: 'border-box', resize: 'vertical', fontFamily: 'inherit' }}
                />
              </details>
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
                return (
                  <a key={job.id} href={href} target="_blank" rel="noreferrer" style={{ textDecoration: 'none', color: 'inherit', background: '#101a16', border: '1px solid #1d352b', borderRadius: 16, padding: 18, display: 'block' }}>
                    <div style={{ color: '#6ee7b7', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>{job.source}</div>
                    <div style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.3, marginBottom: 6, color: '#edf6ef' }}>{job.title}</div>
                    <div style={{ color: '#9ca3af', fontSize: 13, marginBottom: 10 }}>{job.company}</div>
                    <div style={{ color: '#86a094', fontSize: 12 }}>{[job.location || (job.remote ? 'Remote' : null), job.job_type].filter(Boolean).join(' · ') || 'Remote'}</div>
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


