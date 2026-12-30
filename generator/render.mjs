// Renders one program part: Remotion composition "Folktale" (media/src/folktale) to mp4, then loudness normalisation.
// Everything with side effects is injected: renderMedia and selectComposition (from @remotion/renderer), runFfmpeg, serveDir and fs.
// Loudness follows .kiro/steering/broadcast-loudness.md and media/scripts/loudnorm.mjs: two passes of ffmpeg loudnorm,
// I=-24, TP=-2, LRA=7, linear, then a second measurement of the result. Measured values are stored, not only the target.
import { createServer } from 'node:http'
import { readFile, writeFile, mkdtemp, rm, readdir, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const COMPOSITION_ID = 'Folktale'
export const TARGET = Object.freeze({ I: -24, TP: -2, LRA: 7 })

/** Same filter string as media/scripts/loudnorm.mjs. */
export const loudnormBase = ({ I, TP, LRA } = TARGET) => `loudnorm=I=${I}:TP=${TP}:LRA=${LRA}:print_format=json`

export function loudnormPass2(base, m) {
  return `${base}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`
}

/** ffmpeg prints the loudnorm report as JSON at the end of stderr. */
export function parseLoudnormReport(log) {
  const end = log.lastIndexOf('}')
  const start = log.lastIndexOf('{', end)
  if (start < 0 || end < 0) throw new Error('No loudnorm report in ffmpeg output')
  return JSON.parse(log.slice(start, end + 1))
}

/**
 * Two-pass normalisation of the audio of a video. runFfmpeg(args) resolves to { stdout, stderr } and throws on a non-zero exit.
 * Returns { before, after, target, tool, standard, measuredAt }.
 */
export async function normaliseLoudness({ runFfmpeg, input, output, target = TARGET, now = () => new Date() }) {
  const base = loudnormBase(target)
  const measure = async (file) => parseLoudnormReport((await runFfmpeg(['-i', file, '-af', base, '-f', 'null', '-'])).stderr)
  const m = await measure(input)
  await runFfmpeg(['-y', '-i', input, '-af', loudnormPass2(base, m), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', output])
  const a = await measure(output)
  const version = (await runFfmpeg(['-version'])).stdout.split('\n')[0].trim()
  const pick = (r) => ({ I: Number(r.input_i), TP: Number(r.input_tp), LRA: Number(r.input_lra) })
  return {
    target,
    before: pick(m),
    after: pick(a),
    tool: `ffmpeg loudnorm (${version})`,
    standard: 'ITU-R BS.1770',
    measuredAt: now().toISOString(),
    note: 'Normalised to -24 LKFS (simulated broadcast target). Not a compliance certificate.',
  }
}

/** Serves the files of one directory on 127.0.0.1 so the composition can load the narration by URL. Returns { url, close }. */
export function serveDir(dir) {
  const server = createServer(async (req, res) => {
    const name = decodeURIComponent((req.url ?? '/').split('?')[0].slice(1))
    if (!/^[a-z0-9._-]+$/i.test(name)) { res.writeHead(404).end(); return }
    try {
      const body = await readFile(join(dir, name))
      res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Content-Length': body.length, 'Access-Control-Allow-Origin': '*', 'Accept-Ranges': 'none' }).end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => resolve({
      url: `http://127.0.0.1:${server.address().port}`,
      close: () => new Promise((r) => server.close(() => r())),
    }))
  })
}

const dirBytes = async (dir) => {
  let n = 0
  for (const f of await readdir(dir)) n += (await stat(join(dir, f))).size
  return n
}

/**
 * serveUrl: the bundled composition (a directory from `remotion bundle`, or a URL).
 * renderMedia, selectComposition: from @remotion/renderer. runFfmpeg: see normaliseLoudness.
 * Returns renderPart({ part, characters, audio, title, credits }) => { video: Buffer, loudness, measure: { renderMs, tmpBytes } }.
 */
export function createRenderer({
  serveUrl, renderMedia, selectComposition, runFfmpeg, serve = serveDir, makeTmp = () => mkdtemp(join(tmpdir(), 'folktale-')),
  fsApi = { readFile, writeFile, rm }, concurrency = null, crf = 28, browserExecutable = null, burnCaptions = true, now = () => Date.now(),
}) {
  if (!serveUrl || typeof renderMedia !== 'function' || typeof selectComposition !== 'function' || typeof runFfmpeg !== 'function') {
    throw new Error('serveUrl, renderMedia, selectComposition and runFfmpeg are required')
  }
  return async function renderPart({ part, characters, audio, title, credits }) {
    if (!Buffer.isBuffer(audio) || audio.length === 0) throw new Error('Narration audio is required')
    if (!part?.plan?.scenes?.length) throw new Error('Part has no scene plan')
    const tmp = await makeTmp()
    let server
    try {
      await fsApi.writeFile(join(tmp, 'narration.mp3'), audio)
      server = await serve(tmp)
      const inputProps = {
        title, partTitle: part.title, credits, burnCaptions,
        plan: part.plan, characters: characters.map((c) => ({ slug: c.slug, name: c.name, svg: c.svg })), audioSrc: `${server.url}/narration.mp3`,
      }
      const composition = await selectComposition({ serveUrl, id: COMPOSITION_ID, inputProps, ...(browserExecutable ? { browserExecutable } : {}) })
      const raw = join(tmp, 'raw.mp4')
      const started = now()
      await renderMedia({
        composition, serveUrl, codec: 'h264', outputLocation: raw, inputProps, crf, concurrency, audioCodec: 'aac',
        ...(browserExecutable ? { browserExecutable } : {}),
      })
      const renderMs = now() - started
      const out = join(tmp, 'final.mp4')
      const loudness = await normaliseLoudness({ runFfmpeg, input: raw, output: out })
      const video = await fsApi.readFile(out)
      let tmpBytes = null
      try { tmpBytes = await dirBytes(tmp) } catch { /* measurement only */ }
      return { video, loudness, measure: { renderMs, tmpBytes } }
    } finally {
      if (server) await server.close()
      await fsApi.rm(tmp, { recursive: true, force: true })
    }
  }
}
