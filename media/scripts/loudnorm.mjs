// Two-pass loudness normalisation with ffmpeg (ITU-R BS.1770 measurement, EBU R128 style).
// Usage: node scripts/loudnorm.mjs <in> <out> [targetLUFS=-24]
//   -24 is the Japan broadcast target (LKFS = LUFS). YouTube and X normalise playback on their side.
// Writes <out>.loudness.json with the measured values. It measures; it does not certify broadcast compliance.
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const [input, output, target = '-24'] = process.argv.slice(2)
if (!input || !output) {
  console.error('usage: node scripts/loudnorm.mjs <in> <out> [targetLUFS]')
  process.exit(2)
}
const I = Number(target)
const TP = -2
const LRA = 7
const base = `loudnorm=I=${I}:TP=${TP}:LRA=${LRA}:print_format=json`

/** ffmpeg prints the loudnorm report as JSON on stderr. */
function ffmpeg(args) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', ...args], { encoding: 'utf8' })
  if (r.status !== 0) throw new Error(r.stderr.slice(-2000))
  return r.stderr
}
const report = (log) => JSON.parse(log.slice(log.lastIndexOf('{'), log.lastIndexOf('}') + 1))
const measure = (file) => report(ffmpeg(['-i', file, '-af', base, '-f', 'null', '-']))

const m = measure(input)
const pass2 = `${base}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`
ffmpeg(['-y', '-i', input, '-af', pass2, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', output])
const a = measure(output)

const result = {
  target: { I, TP, LRA },
  before: { I: Number(m.input_i), TP: Number(m.input_tp), LRA: Number(m.input_lra) },
  after: { I: Number(a.input_i), TP: Number(a.input_tp), LRA: Number(a.input_lra) },
  note: 'Measured with ffmpeg loudnorm (ITU-R BS.1770). Not a broadcast compliance certificate.',
}
writeFileSync(`${output}.loudness.json`, JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify(result))
