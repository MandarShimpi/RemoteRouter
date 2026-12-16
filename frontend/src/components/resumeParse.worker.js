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
  'flatedecode','filter','decode','decodeparms','predictor','columns','colors','bitspercomponent','device','rgb',
  'cmap','cmapname','cid','cidinit','begincmap','endcmap','begincodespacerange','endcodespacerange',
  'beginbfchar','endbfchar','beginbfrange','endbfrange','adobe','identity','registry','ordering','supplement',
  'defineresource','fontname','fontbbox','italicangle','ascent','descent','capheight','stemv','flags',
  'fontdescriptor','basefont','subtype','type0','type1','truetype','opentype','embedded','encoding','differences',
  'firstchar','lastchar','widths','fontmatrix','charprocs','bbox','glyph','gids','cidtogidmap',
  'catalog','pages','viewerpreferences','annots','structparents','group','transparency','extgstate',
  'colorspace','pattern','shading','xobject','procsets','pdf','xml','xmlns','version','newline','re','obj','ref',
  'null','array','dict','begin','end','q','cm','bt','et','td','tm','tj','rg','sc','n','cs','gs','w','re','ri','run'
]);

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
];

function normalizeToken(w) { return w.toLowerCase().replace(/^[^a-z0-9+#.]+|[^a-z0-9+#.]+$/g, ''); }

function extractKeywords(text) {
  const lower = text.toLowerCase();
  const words = (lower.match(/[a-z][a-z+#.\-]{1,}/g) || []).map(normalizeToken).filter(w => w.length >= 2 && !STOP.has(w) && !/^\d+$/.test(w));
  const counts = new Map();
  for (const w of words) counts.set(w, (counts.get(w) || 0) + 1);
  for (const hint of TECH_HINTS) {
    const re = new RegExp(`(^|[^a-z0-9])${hint.replace(/[.+#]/g, '\\$&')}([^a-z0-9]|$)`, 'i');
    if (re.test(lower)) counts.set(hint, (counts.get(hint) || 0) + 6);
  }
  const phrases = ['full stack', 'front end', 'back end', 'data engineer', 'data scientist', 'product designer', 'project manager'];
  for (const p of phrases) {
    if (lower.includes(p)) for (const part of p.split(' ')) if (!STOP.has(part)) counts.set(part, (counts.get(part) || 0) + 4);
  }
  return [...counts.entries()].sort((a,b) => b[1]-a[1] || b[0].length-a[0].length).map(([w]) => w).slice(0, 10);
}

function decodePdfTextBytes(s) {
  return s.replace(/\\n/g,' ').replace(/\\r/g,' ').replace(/\\t/g,' ').replace(/\\\(/g,'(').replace(/\\\)/g,')').replace(/\\\\/g,'\\')
    .replace(/\\([0-7]{1,3})/g, (_,oct) => String.fromCharCode(parseInt(oct,8)));
}

async function inflatePdfStream(data) {
  if (typeof DecompressionStream === 'undefined') return null;
  for (const fmt of ['deflate', 'deflate-raw']) {
    try {
      const ds = new DecompressionStream(fmt);
      const stream = new Blob([data]).stream().pipeThrough(ds);
      const buf = await new Response(stream).arrayBuffer();
      const slice = buf.byteLength > 2_000_000 ? buf.slice(0, 2_000_000) : buf;
      return new TextDecoder('latin1', { fatal: false }).decode(slice);
    } catch {}
  }
  return null;
}

function extractTextFromPdfString(latin) {
  const chunks = [];
  const max = 120000;
  const src = latin.length > max ? latin.slice(0, max) : latin;
  const tjArrayRe = /\[((?:\([^()\\]*(?:\\.[^()\\]*)*\)|<[^>]*>|\s|-?\d+\.?\d*)*)\]\s*TJ/g;
  let m;
  while ((m = tjArrayRe.exec(src)) !== null) {
    const inner = m[1]; if (!inner) continue;
    const strRe = /\(([^()\\]*(?:\\.[^()\\]*)*)\)|<([0-9A-Fa-f]+)>/g;
    let sm; let part = '';
    while ((sm = strRe.exec(inner)) !== null) {
      if (sm[1] != null) part += decodePdfTextBytes(sm[1]);
      else if (sm[2]) {
        const hex = sm[2].replace(/\s+/g, ''); if (hex.length > 400) continue;
        if (hex.length % 4 === 0 && hex.length > 8) {
          for (let i=0;i+3<hex.length;i+=4){ const code=parseInt(hex.slice(i,i+4),16); if (code>=32&&code<=126) part+=String.fromCharCode(code); else if(code===10||code===13||code===9) part+=' '; }
        } else {
          for (let i=0;i+1<hex.length;i+=2){ const code=parseInt(hex.slice(i,i+2),16); if (code>=32&&code<=126) part+=String.fromCharCode(code); else if(code===10||code===13||code===9) part+=' '; }
        }
      }
      if (part.length > 2000) break;
    }
    const cleaned = part.replace(/\s+/g,' ').trim();
    if (cleaned) chunks.push(cleaned);
    if (chunks.length > 2000) break;
  }
  const tjRe = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g;
  while ((m = tjRe.exec(src)) !== null) { const t = decodePdfTextBytes(m[1]).replace(/\s+/g,' ').trim(); if (t) chunks.push(t); if (chunks.length > 2500) break; }
  const hexTjRe = /<([0-9A-Fa-f\s]+)>\s*Tj/g;
  while ((m = hexTjRe.exec(src)) !== null) {
    const hex = m[1].replace(/\s+/g,''); if (hex.length>400) continue; let out='';
    if (hex.length % 4 === 0 && hex.length > 8) { for (let i=0;i+3<hex.length;i+=4){ const code=parseInt(hex.slice(i,i+4),16); if(code>=32&&code<=126) out+=String.fromCharCode(code);} }
    else { for (let i=0;i+1<hex.length;i+=2){ const code=parseInt(hex.slice(i,i+2),16); if(code>=32&&code<=126) out+=String.fromCharCode(code);} }
    const cleaned = out.replace(/\s+/g,' ').trim(); if (cleaned) chunks.push(cleaned); if (chunks.length>3000) break;
  }
  return chunks;
}

async function extractTextFromPdfBytes(bytes) {
  const maxBytes = 6_000_000;
  const data = bytes.length > maxBytes ? bytes.slice(0, maxBytes) : bytes;
  const latin = new TextDecoder('latin1', { fatal: false }).decode(data);
  const sources = [];
  const streamRe = /<<([^<>]{0,1200})>>\s*stream(?:\r\n|\n|\r)/g;
  let sm; let streamCount = 0;
  while ((sm = streamRe.exec(latin)) !== null) {
    const dict = sm[1] || '';
    if (!/FlateDecode/i.test(dict)) continue;
    const start = sm.index + sm[0].length;
    const end = latin.indexOf('endstream', start);
    if (end < 0 || end <= start) continue;
    let dataEnd = end; if (dataEnd>start && latin[dataEnd-1]==='\n') dataEnd--; if (dataEnd>start && latin[dataEnd-1]==='\r') dataEnd--;
    const raw = data.slice(start, dataEnd);
    if (raw.length < 8 || raw.length > 1_500_000) continue;
    const inflated = await inflatePdfStream(raw);
    if (inflated && inflated.length > 0 && /Tj|TJ|Tm|Td|Tf|BT|ET/.test(inflated)) sources.push(inflated);
    streamCount++; if (streamCount >= 40) break;
  }
  sources.push(latin.length > 300000 ? latin.slice(0, 300000) : latin);
  const chunks = [];
  for (const src of sources) { chunks.push(...extractTextFromPdfString(src)); if (chunks.join(' ').length > 30000) break; }
  let joined = chunks.join(' ').replace(/\s{2,}/g,' ').trim();
  joined = joined.replace(/\b(obj|endobj|stream|endstream|xref|trailer|startxref|FlateDecode|Filter|Length|Type|Font|Page|Parent|Resources|Contents|MediaBox|CropBox|ProcSet|CIDToGIDMap|ToUnicode|FontDescriptor|BaseFont)\b/g,' ').replace(/\s{2,}/g,' ').trim();
  if (joined.length > 40) return joined.slice(0, 20000);
  const textish = sources.filter(s => /Tj|TJ|Tm|Td/.test(s)).slice(0,10);
  const fallback = [];
  for (const src of textish) {
    const cleaned = src.replace(/<<[^<>]{0,500}>>/g,' ').replace(/\\[nrt()\\]/g,' ').replace(/[^A-Za-z0-9@._+\-/# ]+/g,' ').replace(/\s{2,}/g,' ');
    const runs = cleaned.match(/[A-Za-z][A-Za-z0-9@._+\-/#]{2,}/g) || [];
    for (const r of runs) { const t=r.trim(); if (t.length<3||t.length>40) continue; if (STOP.has(t.toLowerCase())) continue; fallback.push(t); if (fallback.length>800) break; }
    if (fallback.length>800) break;
  }
  return fallback.join(' ').replace(/\s{2,}/g,' ').trim().slice(0,12000);
}

async function extractTextFromDocx(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const readStr = (off, len) => decoder.decode(bytes.slice(off, off + len));
  let docXml = '';
  for (let i = 0; i < bytes.length - 30; i++) {
    if (view.getUint32(i, true) !== 0x04034b50) continue;
    const method = view.getUint16(i + 8, true);
    const compSize = view.getUint32(i + 18, true);
    const nameLen = view.getUint16(i + 26, true);
    const extraLen = view.getUint16(i + 28, true);
    const name = readStr(i + 30, nameLen);
    const dataStart = i + 30 + nameLen + extraLen;
    const data = bytes.slice(dataStart, dataStart + compSize);
    if (name === 'word/document.xml') {
      if (method === 0) docXml = decoder.decode(data);
      else if (method === 8 && typeof DecompressionStream !== 'undefined') {
        try { const ds = new DecompressionStream('deflate-raw'); const stream = new Blob([data]).stream().pipeThrough(ds); docXml = await new Response(stream).text(); } catch {}
      }
      break;
    }
  }
  if (docXml) {
    const texts = []; const re = /<w:t[^>]*>([\s\S]*?)<\/w:t>/g; let tm;
    while ((tm = re.exec(docXml)) !== null) texts.push(tm[1]);
    const out = texts.join(' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#\d+;/g,' ').replace(/\s{2,}/g,' ').trim();
    if (out.length > 20) return out;
  }
  const latin = new TextDecoder('latin1', { fatal: false }).decode(bytes);
  const runs = latin.match(/[A-Za-z][A-Za-z0-9@._+\-/# ]{3,}/g) || [];
  return runs.join(' ').replace(/\s{2,}/g,' ').trim().slice(0, 12000);
}

async function parseResume(name, buffer) {
  const lower = (name || '').toLowerCase();
  const bytes = new Uint8Array(buffer);
  let text = '';
  let note;
  if (lower.endsWith('.txt') || lower.endsWith('.md') || lower.endsWith('.csv')) {
    text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  } else if (lower.endsWith('.pdf')) {
    text = await extractTextFromPdfBytes(bytes);
    if (text.length < 40) note = 'This PDF could not be fully read in-browser (it may be scanned/image-based). Type your target role or skills below, or paste resume text.';
  } else if (lower.endsWith('.docx')) {
    text = await extractTextFromDocx(bytes);
    if (text.length < 40) note = 'This DOCX was hard to read automatically. Add your target role/skills below for the best match.';
  } else if (lower.endsWith('.doc')) {
    const latin = new TextDecoder('latin1', { fatal: false }).decode(bytes);
    const runs = latin.match(/[A-Za-z][A-Za-z0-9@._+\-/# ]{3,}/g) || [];
    text = runs.join(' ').replace(/\s{2,}/g,' ').trim();
    note = text.length < 40 ? 'Legacy .doc files are hard to parse in-browser. For best results use PDF/DOCX/TXT or type skills below.' : undefined;
  } else {
    text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  }
  const nameHints = (name || '').replace(/\.[^.]+$/, ' ').replace(/[_\-]+/g, ' ');
  const combined = `${text}\n${nameHints}`;
  const keywords = extractKeywords(combined);
  return { text: combined.slice(0, 20000), keywords, note: note || (keywords.length === 0 ? 'I could not detect clear keywords from this file. Type your target role or skills below (for example: "react typescript frontend").' : undefined) };
}

self.onmessage = async (e) => {
  const { name, buffer } = e.data || {};
  try {
    const result = await parseResume(name, buffer);
    self.postMessage({ ok: true, ...result });
  } catch (err) {
    self.postMessage({ ok: false, error: err?.message || 'Parse failed' });
  }
};
