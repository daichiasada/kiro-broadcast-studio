import updates from '../shared/updates.json' with { type: 'json' }

export const MAX_ITEMS = 3
export const HEADLINE_MAX = 40
export const LINE_MAX = 130

/** Looks the updates up by id in our curated list. Anything else is rejected, so no outside text reaches the model. */
export function findUpdates(ids) {
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > MAX_ITEMS || new Set(ids).size !== ids.length) return null
  const list = ids.map((id) => updates.items.find((u) => u.id === id))
  return list.every(Boolean) ? list : null
}

export function buildCopyPrompt(list) {
  return {
    system:
      'You are a copywriter at a small ad agency. You write short TV commercial lines in English about official AWS and Kiro updates. ' +
      'Use ONLY the facts you are given. Do not add numbers, names, dates, prices or claims that are not in the facts. ' +
      'Friendly, upbeat, plain words, no hype. Output only JSON, no prose.',
    user:
      list.map((u, i) => `Item ${i + 1}\nid: ${u.id}\nproduct: ${u.product}\nheadline: ${u.headline}\nfacts: ${u.blurb}`).join('\n\n') +
      `\n\nReturn JSON: {"items":[{"id":"<same id>","headline":"<at most ${HEADLINE_MAX} characters>","line":"<one sentence, at most ${LINE_MAX} characters>"}]} ` +
      'with exactly one entry per item, in the same order.',
  }
}

const numbersIn = (s) => s.match(/\d+(?:[.,]\d+)?/g) ?? []
const clean = (v) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()

/** Accepts the model's answer only if it is safe and faithful. Returns null otherwise (the caller keeps the curated text). */
export function parseCopy(list, text) {
  let json
  try {
    json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))
  } catch {
    return null
  }
  const items = json?.items
  if (!Array.isArray(items) || items.length !== list.length) return null
  const out = []
  for (let i = 0; i < list.length; i++) {
    const it = items[i]
    if (!it || it.id !== list[i].id) return null
    const headline = clean(it.headline)
    const line = clean(it.line)
    if (!headline || !line || headline.length > HEADLINE_MAX || line.length > LINE_MAX) return null
    if (/https?:|www\.|[<>{}[\]]/i.test(headline + line)) return null
    const source = `${list[i].headline} ${list[i].blurb}`
    const known = new Set(numbersIn(source))
    if (numbersIn(`${headline} ${line}`).some((n) => !known.has(n))) return null // an invented number
    out.push({ id: list[i].id, headline, line })
  }
  return out
}
