// Measures one real Remotion render of the Folktale composition with the same code the Lambda uses (render.mjs).
// It is a MEASUREMENT of THIS machine. Run it inside the Lambda container image to get Lambda numbers.
//   node scripts/measure-render.mjs --serve-url <bundle dir> [--seconds 60] [--chrome <headless shell>] [--ffmpeg <ffmpeg>] [--concurrency N]
// Narration is a generated tone (no Polly call), so loudness numbers describe the tone, not speech. Frames, scenes, captions,
// SVG characters, encoding and two-pass loudnorm are real. Peak memory is the sum of resident memory of this process and its
// children, sampled every 250 ms. /tmp use is the peak size of a private TMPDIR, sampled every 500 ms.
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir, cpus, totalmem } from 'node:os'
import { join } from 'node:path'

const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i >= 0 ? process.argv[i + 1] : def }
const seconds = Number(arg('seconds', '60'))
const serveUrl = arg('serve-url')
const ffmpegBin = arg('ffmpeg', process.env.FFMPEG_BIN ?? 'ffmpeg')
const chrome = arg('chrome', process.env.CHROME_BIN ?? null)
const concurrency = arg('concurrency') ? Number(arg('concurrency')) : null
if (!serveUrl || !Number.isFinite(seconds) || seconds < 5) throw new Error('usage: --serve-url <dir> [--seconds >=5]')

const root = mkdtempSync(join(tmpdir(), 'measure-'))
process.env.TMPDIR = join(root, 'tmp') // everything Remotion and Chrome write goes here, so it can be measured
execFileSync('mkdir', ['-p', process.env.TMPDIR])

const { renderMedia, selectComposition } = await import('@remotion/renderer')
const { createRenderer } = await import('../render.mjs')
const { ffmpegRunner } = await import('../lambda-deps.mjs')
const { planScenes } = await import('../src/scenes.mjs')
const { buildCharacterSet } = await import('../src/characters.mjs')

// Narration stand-in: a quiet tone of the right length.
const mp3 = join(root, 'tone.mp3')
const gen = spawnSync(ffmpegBin, ['-hide_banner', '-nostdin', '-y', '-f', 'lavfi', '-i', `sine=frequency=220:duration=${seconds}`, '-ac', '1', '-ar', '24000', '-b:a', '48k', mp3], { encoding: 'utf8' })
if (gen.status !== 0) throw new Error(gen.stderr.slice(-500))
const audio = readFileSync(mp3)

const sentences = [
  'Gon the Fox was a lonely little fox who lived in the forest.', 'One autumn day Hyoju was fishing by the river.', 'Gon watched him from the tall grass.',
  'The villagers gathered at the shrine when the festival began.', 'Hyoju carried a basket of chestnuts home for his mother.', 'Gon felt sorry for what he had done.',
]
const items = Array.from({ length: Math.ceil(seconds / 6) }, (_, i) => ({ ord: i, en: sentences[i % sentences.length], seconds: Math.min(6, seconds - i * 6) })).filter((x) => x.seconds > 0)
const characters = buildCharacterSet([
  { name: 'Gon the Fox', description: 'x' }, { name: 'Hyoju', description: 'x' }, { name: 'The Villagers', description: 'x' },
])
const part = { n: 1, title: 'Part 1', seconds, plan: planScenes({ items, characters: characters.map((c) => ({ slug: c.slug, name: c.name })) }) }

const rssOf = (pid) => { try { return Number(/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${pid}/status`, 'utf8'))?.[1] ?? 0) } catch { return 0 } }
const children = (pid) => { try { return readFileSync(`/proc/${pid}/task/${pid}/children`, 'utf8').trim().split(/\s+/).filter(Boolean).map(Number) } catch { return [] } }
const tree = (pid) => [pid, ...children(pid).flatMap(tree)]
const dirSize = (dir) => { let n = 0; try { for (const f of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, f.name); n += f.isDirectory() ? dirSize(p) : statSync(p).size } } catch { /* removed while reading */ } return n }
let peakRssKb = 0
let peakTmp = 0
const memTimer = setInterval(() => { peakRssKb = Math.max(peakRssKb, tree(process.pid).reduce((n, p) => n + rssOf(p), 0)) }, 250)
const tmpTimer = setInterval(() => { peakTmp = Math.max(peakTmp, dirSize(process.env.TMPDIR)) }, 500)

const renderPart = createRenderer({ serveUrl, renderMedia, selectComposition, runFfmpeg: ffmpegRunner(ffmpegBin), browserExecutable: chrome, concurrency })
const started = Date.now()
const res = await renderPart({ part, characters, audio, title: 'Gon the Fox', credits: 'Measurement run: narration is a tone, not speech.' })
const wallMs = Date.now() - started
clearInterval(memTimer)
clearInterval(tmpTimer)
writeFileSync(join(root, 'out.mp4'), res.video)
const probe = spawnSync(ffmpegBin, ['-hide_banner', '-i', join(root, 'out.mp4')], { encoding: 'utf8' }).stderr
console.log(JSON.stringify({
  label: 'LOCAL measurement, not Lambda',
  machine: { cpus: cpus().length, totalMemMB: Math.round(totalmem() / 1048576), node: process.version },
  clipSeconds: seconds, frames: part.plan.totalFrames, scenes: part.plan.scenes.length, concurrency: concurrency ?? 'remotion default',
  wallMs, renderMediaMs: res.measure.renderMs, wallPerClipSecond: Number((wallMs / 1000 / seconds).toFixed(2)),
  peakRssMB: Math.round(peakRssKb / 1024), peakTmpMB: Math.round(peakTmp / 1048576), outputBytes: res.video.length,
  loudness: { before: res.loudness.before, after: res.loudness.after, tool: res.loudness.tool },
  video: /Video: [^\n]*/.exec(probe)?.[0], audio: /Audio: [^\n]*/.exec(probe)?.[0], duration: /Duration: [^,]*/.exec(probe)?.[0],
  outputFile: join(root, 'out.mp4'),
}, null, 2))
