// Sentence-preserving chunking with a coverage check, and a keyword search that mirrors the FTS use in Postgres.

const CLOSERS = '」』）〕】”’'
const SENTENCE_RE = new RegExp(`[^。！？\\n]*(?:[。！？]+[${CLOSERS}]*|$)`, 'gu')

export function splitSentences(paragraph) {
  const out = []
  for (const m of paragraph.matchAll(SENTENCE_RE)) if (m[0]) out.push(m[0])
  return out
}

/**
 * Splits text (paragraphs separated by "\n") into ordered chunks of at most maxChars characters.
 * A chunk never crosses a paragraph. Sentences are kept whole unless one alone exceeds maxChars,
 * in which case it is cut at maxChars. Returns [{ ord, para, text }].
 */
export function chunkText(text, { maxChars = 400 } = {}) {
  if (!Number.isInteger(maxChars) || maxChars < 20) throw new Error('maxChars must be an integer of at least 20')
  const chunks = []
  const paragraphs = text.split('\n').filter((p) => p.trim() !== '')
  paragraphs.forEach((p, para) => {
    let cur = ''
    const flush = () => { if (cur) chunks.push({ ord: chunks.length, para, text: cur }); cur = '' }
    for (const s of splitSentences(p)) {
      if (s.length > maxChars) {
        flush()
        const cps = Array.from(s)
        for (let i = 0; i < cps.length; i += maxChars) {
          cur = cps.slice(i, i + maxChars).join('')
          flush()
        }
      } else if (cur.length + s.length > maxChars) {
        flush()
        cur = s
      } else cur += s
    }
    flush()
  })
  return chunks
}

const squash = (s) => s.replace(/\s+/g, '')

/** Proves nothing was dropped, added or reordered: the chunks, joined, equal the source (ignoring whitespace). */
export function checkCoverage(source, chunks) {
  const a = squash(source)
  const b = squash(chunks.map((c) => c.text).join(''))
  const ordered = chunks.every((c, i) => c.ord === i)
  if (a === b && ordered) return { ok: true, sourceChars: a.length, chunkChars: b.length }
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i++
  return { ok: false, sourceChars: a.length, chunkChars: b.length, firstDifference: i, ordered }
}

export function assertCoverage(source, chunks) {
  const r = checkCoverage(source, chunks)
  if (!r.ok) throw new Error(`Chunk coverage failed at character ${r.firstDifference ?? 0}`)
  return r
}

/**
 * Keyword search over chunks. Mirrors websearch/plainto_tsquery use on folktale_chunks.tsv: every term
 * must match (AND). Japanese has no word breaks under the 'simple' text search config, so terms match as
 * substrings. Results keep story order. `field` is 'ja_text' (default) or 'en_text'.
 */
export function searchChunks(chunks, query, { field = 'text', limit = 20 } = {}) {
  const terms = String(query).toLowerCase().split(/[\s\u3000]+/).filter(Boolean)
  if (terms.length === 0) return []
  return chunks
    .filter((c) => { const t = String(c[field] ?? '').toLowerCase(); return terms.every((q) => t.includes(q)) })
    .slice(0, limit)
}
