// Checks that every video program still exists, still embeds, and that its length still matches programs.json.
// Run from app/: node scripts/check-embeds.mjs   (exit 1 on any problem)
import programs from '../shared/programs.json' with { type: 'json' }

let bad = 0
for (const p of programs.programs.filter((x) => x.kind === 'video')) {
  const res = await fetch(`https://www.youtube.com/watch?v=${p.youtubeId}`, { headers: { 'user-agent': 'Mozilla/5.0', 'accept-language': 'en' } })
  const html = await res.text()
  const embeds = /"playableInEmbed":true/.test(html)
  const len = Number(html.match(/"lengthSeconds":"(\d+)"/)?.[1] ?? 0)
  const ok = res.ok && embeds && Math.abs(len - p.seconds) <= 5 && len >= 300 && len <= 900
  if (!ok) bad++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${p.id} (${p.youtubeId}) http=${res.status} embeds=${embeds} length=${len}s expected=${p.seconds}s`)
}
process.exit(bad ? 1 : 0)
