#!/usr/bin/env node
// Usage: node scripts/ab-report.mjs [file]   (reads stdin when no file is given)
// Input: log text with one JSON object per line. Lines that are not JSON or not {"kbs":"ab"} are ignored.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const METRICS = ['kiro_click', 'drill_run', 'panel_open', 'building_open']
export const BUCKETS = [10, 30, 60, 180]
export const MIN_N = 100

/** Extract ab records from raw text. Tolerates prefixes such as a CloudWatch timestamp before the JSON. */
export function parseLines(text) {
  const out = []
  for (const line of String(text).split('\n')) {
    const i = line.indexOf('{')
    if (i < 0) continue
    try {
      const o = JSON.parse(line.slice(i))
      if (o && o.kbs === 'ab' && typeof o.anon === 'string' && (o.variant === 'a' || o.variant === 'b') && typeof o.event === 'string') out.push(o)
    } catch {
      // not JSON
    }
  }
  return out
}

/** Dedupe by anon: a visitor counts once, under the variant of their first record. */
export function summarize(records) {
  const empty = () => ({ visitors: 0, exposures: 0, rates: Object.fromEntries(METRICS.map((m) => [m, 0])), buckets: Object.fromEntries(BUCKETS.map((b) => [b, 0])) })
  const res = { a: empty(), b: empty() }
  const seen = new Map()
  for (const r of records) {
    let v = seen.get(r.anon)
    if (!v) {
      v = { variant: r.variant, exposure: false, events: new Set(), buckets: new Set() }
      seen.set(r.anon, v)
    }
    if (r.event === 'exposure') v.exposure = true
    else if (METRICS.includes(r.event)) v.events.add(r.event)
    else if (r.event === 'time_bucket' && BUCKETS.includes(r.tbucket)) v.buckets.add(r.tbucket)
  }
  for (const v of seen.values()) {
    const s = res[v.variant]
    s.visitors++
    if (v.exposure) s.exposures++
    for (const m of v.events) s.rates[m]++
    for (const b of v.buckets) s.buckets[b]++
  }
  return res
}

function erf(x) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x))
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)
  return x >= 0 ? y : -y
}

/** Two-sided p-value of a two-proportion z-test. Returns null when it is undefined. */
export function zTest(x1, n1, x2, n2) {
  if (!n1 || !n2) return null
  const p = (x1 + x2) / (n1 + n2)
  const se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2))
  if (se === 0) return null
  const z = (x1 / n1 - x2 / n2) / se
  return 1 - erf(Math.abs(z) / Math.SQRT2)
}

const pct = (x, n) => (n ? `${((100 * x) / n).toFixed(1)}%` : 'n/a')

export function formatReport(sum) {
  const { a, b } = sum
  const rows = [
    ...METRICS.map((m) => [m, a.rates[m], b.rates[m]]),
    ...BUCKETS.map((t) => [`reached ${t}s`, a.buckets[t], b.buckets[t]]),
  ]
  const lines = [
    'A/B report (visitors deduped by anon id)',
    `unique visitors: A=${a.visitors} B=${b.visitors}`,
    `exposures:       A=${a.exposures} B=${b.exposures}`,
    '',
    'metric'.padEnd(16) + 'A'.padEnd(16) + 'B'.padEnd(16) + 'p (z-test)',
  ]
  for (const [name, xa, xb] of rows) {
    const p = zTest(xa, a.visitors, xb, b.visitors)
    lines.push(name.padEnd(16) + `${xa} (${pct(xa, a.visitors)})`.padEnd(16) + `${xb} (${pct(xb, b.visitors)})`.padEnd(16) + (p === null ? 'n/a' : p.toFixed(4)))
  }
  if (a.visitors < MIN_N || b.visitors < MIN_N) {
    lines.push('', `WARNING: fewer than ${MIN_N} visitors in a variant (A=${a.visitors}, B=${b.visitors}). Differences are not reliable.`)
  }
  return lines.join('\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2]
  const text = readFileSync(file ?? 0, 'utf8')
  console.log(formatReport(summarize(parseLines(text))))
}
