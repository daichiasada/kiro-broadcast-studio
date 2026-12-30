// Splits the English narration into program parts of about 15 minutes or less, at chunk boundaries.
export const MAX_PART_SECONDS = 900
export const WORDS_PER_MINUTE = 150

const wordCount = (s) => (s.trim().match(/\S+/g) ?? []).length

/** Seconds of narration: words at 150 wpm, pauses at sentence ends, commas and the end of the chunk. */
export function estimateSeconds(text) {
  const sentences = (text.match(/[.!?]+(?=["'”’)]*(?:\s|$))/g) ?? []).length
  const minor = (text.match(/[,;:—]/g) ?? []).length
  return (wordCount(text) / WORDS_PER_MINUTE) * 60 + sentences * 0.35 + minor * 0.15 + 0.6
}

/** Item duration: real Polly duration (seconds) when known, otherwise the estimate. */
export const itemSeconds = (item) => (Number.isFinite(item.seconds) && item.seconds > 0 ? item.seconds : estimateSeconds(item.en))

export const partTitle = (n) => `Part ${n}`
/** Japanese credit label: 前編/後編 for two parts, 全編 for one, 第N部 otherwise. */
export function partTitleJa(n, total) {
  if (total === 1) return '全編'
  if (total === 2) return n === 1 ? '前編' : '後編'
  return `第${n}部`
}

/**
 * items: [{ ord, en, seconds? }] in story order. Returns [{ title, titleJa, items, seconds }].
 * Parts are balanced (about total / ceil(total / max)) and none exceeds maxSeconds. Nothing is dropped or reordered.
 */
export function splitIntoParts(items, { maxSeconds = MAX_PART_SECONDS } = {}) {
  if (items.length === 0) throw new Error('Nothing to split')
  const durations = items.map(itemSeconds)
  const big = durations.findIndex((d) => d > maxSeconds)
  if (big >= 0) throw new Error(`Chunk ${items[big].ord} alone exceeds ${maxSeconds} s`)
  const total = durations.reduce((a, b) => a + b, 0)
  for (let n = Math.max(1, Math.ceil(total / maxSeconds)); n <= items.length; n++) {
    const target = total / n
    const groups = []
    let cur = []
    let acc = 0
    items.forEach((item, i) => {
      const d = durations[i]
      const full = cur.length > 0 && (acc + d > maxSeconds || (acc >= target && groups.length < n - 1))
      if (full) { groups.push({ items: cur, seconds: acc }); cur = []; acc = 0 }
      cur.push(item)
      acc += d
    })
    groups.push({ items: cur, seconds: acc })
    if (groups.every((g) => g.seconds <= maxSeconds)) {
      return groups.map((g, i) => ({
        title: partTitle(i + 1), titleJa: partTitleJa(i + 1, groups.length), items: g.items, seconds: Math.round(g.seconds),
      }))
    }
  }
  throw new Error('Could not split into parts')
}

/** Throws unless the parts hold exactly the given items, in order. */
export function assertPartsCover(items, parts) {
  const a = items.map((i) => i.ord).join(',')
  const b = parts.flatMap((p) => p.items.map((i) => i.ord)).join(',')
  if (a !== b) throw new Error('Parts do not cover all chunks in order')
}
