// Scene planner: narration timing (per chunk, with sentence marks) to caption cues and scenes for the Remotion composition.
// Pure functions. Times in seconds unless a name says frames. The composition (media/src/folktale) only draws what this plans.

export const BACKGROUND_COUNT = 4
export const MAX_CUE_CHARS = 84 // about two lines of 42 characters

const SENTENCE = /[^.!?\n]+(?:[.!?]+["'”’)]*|$)/g

/** Splits text into pieces of at most maxChars at word boundaries. Nothing is dropped. */
export function wrapCue(text, maxChars = MAX_CUE_CHARS) {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean)
  const out = []
  let cur = ''
  for (const w of words) {
    if (cur && cur.length + 1 + w.length > maxChars) { out.push(cur); cur = w } else cur = cur ? `${cur} ${w}` : w
  }
  if (cur) out.push(cur)
  return out
}

/** Divides [start, end] between pieces of text in proportion to their length. */
function spread(pieces, start, end) {
  const total = pieces.reduce((n, p) => n + p.length, 0) || 1
  let t = start
  return pieces.map((text, i) => {
    const e = i === pieces.length - 1 ? end : t + ((end - start) * text.length) / total
    const cue = { start: t, end: e, text }
    t = e
    return cue
  })
}

/**
 * items: [{ en, seconds, marks?: [{ time (ms from the start of this item's audio), value }] }] in story order.
 * Returns cues [{ start, end, text }] relative to the start of the first item. One cue source for the .vtt file and the burned captions.
 * Sentence marks give the timing when present; otherwise sentences share the item's time by length.
 */
export function buildCues(items, { maxChars = MAX_CUE_CHARS } = {}) {
  const cues = []
  let offset = 0
  for (const item of items) {
    const end = offset + item.seconds
    let sentences
    if (Array.isArray(item.marks) && item.marks.length > 0) {
      sentences = item.marks.map((m, i) => {
        const s = offset + Math.min(item.seconds, m.time / 1000)
        const next = i + 1 < item.marks.length ? offset + Math.min(item.seconds, item.marks[i + 1].time / 1000) : end
        return { start: s, end: next, text: String(m.value) }
      })
    } else {
      const pieces = (item.en.match(SENTENCE) ?? []).map((s) => s.trim()).filter(Boolean)
      sentences = spread(pieces.length ? pieces : [item.en.trim()], offset, end)
    }
    for (const s of sentences) {
      const pieces = wrapCue(s.text, maxChars)
      if (pieces.length === 0) continue
      cues.push(...spread(pieces, s.start, s.end))
    }
    offset = end
  }
  // Enforce order and no overlap; a cue is never shorter than a tenth of a second.
  for (let i = 0; i < cues.length; i++) {
    const next = cues[i + 1]
    if (next && cues[i].end > next.start) cues[i].end = next.start
    if (cues[i].end - cues[i].start < 0.1) cues[i].end = cues[i].start + 0.1
  }
  return cues
}

const pad = (n, w) => String(n).padStart(w, '0')
const stamp = (sec) => {
  const ms = Math.round(sec * 1000)
  return `${pad(Math.floor(ms / 3600000), 2)}:${pad(Math.floor(ms / 60000) % 60, 2)}:${pad(Math.floor(ms / 1000) % 60, 2)}.${pad(ms % 1000, 3)}`
}

/** WebVTT text from cues. */
export function cuesToVtt(cues) {
  const body = cues.map((c, i) => `${i + 1}\n${stamp(c.start)} --> ${stamp(c.end)}\n${c.text.replace(/\s+/g, ' ').trim()}`)
  return `WEBVTT\n\n${body.join('\n\n')}\n`
}

const STOP = new Set(['the', 'of', 'and', 'a', 'an', 'little', 'old'])

/** Words that identify a character in narration: its name without articles. */
export function nameTokens(name) {
  return name.toLowerCase().split(/[^a-z0-9']+/).filter((t) => t.length >= 3 && !STOP.has(t))
}

/** Slugs of characters mentioned in text, in order of first mention. */
export function mentioned(text, characters) {
  const lower = text.toLowerCase()
  const found = []
  for (const c of characters) {
    let first = Infinity
    for (const t of nameTokens(c.name)) {
      const m = new RegExp(`(?:^|[^a-z0-9])${t.replace(/[^a-z0-9']/g, '')}(?:[^a-z0-9]|$)`).exec(lower)
      if (m) first = Math.min(first, m.index)
    }
    if (first !== Infinity) found.push({ slug: c.slug, first })
  }
  return found.sort((a, b) => a.first - b.first).map((f) => f.slug)
}

/**
 * Plans scenes for one part.
 * items: as in buildCues. characters: [{ slug, name }]. Returns
 * { fps, totalFrames, scenes: [{ index, startFrame, durationFrames, background, cast: [slug], captions: [{ startFrame, endFrame, text }] }] }.
 * Scenes follow chunk boundaries, last 12 to 40 s, tile the part exactly (the durations add up to totalFrames) and each has 1 or 2 cast members.
 */
export function planScenes({ items, characters, fps = 30, minSceneSeconds = 12, maxSceneSeconds = 40 }) {
  if (!Array.isArray(items) || items.length === 0) throw new Error('Nothing to plan')
  if (!Array.isArray(characters) || characters.length === 0) throw new Error('At least one character is needed')
  if (!Number.isInteger(fps) || fps < 1) throw new Error('fps must be a positive integer')
  for (const it of items) if (!Number.isFinite(it.seconds) || it.seconds <= 0) throw new Error('Every item needs positive seconds')

  const groups = []
  let cur = []
  let acc = 0
  for (const it of items) {
    if (cur.length > 0 && (acc >= minSceneSeconds || acc + it.seconds > maxSceneSeconds)) { groups.push({ items: cur, seconds: acc }); cur = []; acc = 0 }
    cur.push(it)
    acc += it.seconds
  }
  if (cur.length > 0) {
    const last = groups.at(-1)
    if (last && acc < minSceneSeconds / 2) { last.items.push(...cur); last.seconds += acc } else groups.push({ items: cur, seconds: acc })
  }

  const total = items.reduce((n, it) => n + it.seconds, 0)
  const cues = buildCues(items)
  const totalFrames = Math.max(groups.length, Math.round(total * fps))
  let t = 0
  let prevEnd = 0
  let prevCast = [characters[0].slug]
  const scenes = groups.map((g, index) => {
    t += g.seconds
    const endFrame = index === groups.length - 1 ? totalFrames : Math.min(totalFrames - (groups.length - 1 - index), Math.max(prevEnd + 1, Math.round(t * fps)))
    const startFrame = prevEnd
    prevEnd = endFrame
    const text = g.items.map((i) => i.en).join(' ')
    const cast = mentioned(text, characters).slice(0, 2)
    const usedCast = cast.length > 0 ? cast : prevCast
    prevCast = usedCast
    const captions = cues
      .map((c) => ({ startFrame: Math.round(c.start * fps) - startFrame, endFrame: Math.round(c.end * fps) - startFrame, text: c.text }))
      .filter((c) => c.endFrame > 0 && c.startFrame < endFrame - startFrame)
      .map((c) => ({ ...c, startFrame: Math.max(0, c.startFrame), endFrame: Math.min(endFrame - startFrame, c.endFrame) }))
      .filter((c) => c.endFrame > c.startFrame)
    return { index, startFrame, durationFrames: endFrame - startFrame, background: index % BACKGROUND_COUNT, cast: usedCast, captions }
  })
  return { fps, totalFrames, scenes }
}

/** Throws unless the plan tiles [0, totalFrames) exactly and every caption lies inside its scene. */
export function assertPlan(plan) {
  let at = 0
  for (const s of plan.scenes) {
    if (s.startFrame !== at || s.durationFrames < 1) throw new Error(`Scene ${s.index} does not follow the previous one`)
    at += s.durationFrames
    for (const c of s.captions) if (c.startFrame < 0 || c.endFrame > s.durationFrames || c.endFrame <= c.startFrame) throw new Error(`Caption outside scene ${s.index}`)
  }
  if (at !== plan.totalFrames) throw new Error('Scenes do not add up to the part length')
  return plan
}
