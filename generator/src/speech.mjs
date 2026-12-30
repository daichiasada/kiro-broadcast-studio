// English narration with Amazon Polly. The client and command class are injected.
export const POLLY_MAX_CHARS = 3000
const SAFE_CHARS = 2800 // under the 3,000 billed-character request limit
export const ENGINES = ['standard', 'neural', 'long-form', 'generative']

export const escapeSsml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')

export const buildSsml = (text) => `<speak>${escapeSsml(text)}</speak>`

/** Splits text into pieces of at most maxChars, at sentence ends (then spaces). No characters are lost. */
export function splitForPolly(text, maxChars = SAFE_CHARS) {
  const pieces = []
  let cur = ''
  const push = (s) => {
    if (cur.length + s.length > maxChars && cur) { pieces.push(cur); cur = '' }
    cur += s
  }
  for (const sentence of text.match(/[^.!?\n]+(?:[.!?]+["'”’)]*\s*|\n+|$)|\n+/g) ?? []) {
    if (sentence.length <= maxChars) { push(sentence); continue }
    for (const word of sentence.match(/\S+\s*|\s+/g)) {
      if (word.length > maxChars) { // a single word longer than the limit: cut by characters
        for (let i = 0; i < word.length; i += maxChars) push(word.slice(i, i + maxChars))
      } else push(word)
    }
  }
  if (cur) pieces.push(cur)
  return pieces
}

async function toBuffer(stream) {
  if (!stream) throw new Error('Polly returned no audio')
  if (stream instanceof Uint8Array) return Buffer.from(stream)
  if (typeof stream.transformToByteArray === 'function') return Buffer.from(await stream.transformToByteArray())
  const parts = []
  for await (const part of stream) parts.push(Buffer.from(part))
  return Buffer.concat(parts)
}

const BITRATES_V1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
const BITRATES_V2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
const RATES = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] }

/** Length of the ID3v2 tag at the start of buf (0 when none). */
export function id3Length(buf) {
  if (buf.length >= 10 && buf.toString('latin1', 0, 3) === 'ID3') {
    return 10 + ((buf[6] & 0x7f) << 21 | (buf[7] & 0x7f) << 14 | (buf[8] & 0x7f) << 7 | (buf[9] & 0x7f))
  }
  return 0
}

/** Duration in seconds of an MPEG audio layer III stream, by walking frame headers. */
export function mp3Duration(buf) {
  let p = id3Length(buf)
  let samples = 0
  let rate = 0
  while (p + 4 <= buf.length) {
    const h = buf.readUInt32BE(p)
    const version = (h >>> 19) & 3
    const layer = (h >>> 17) & 3
    const br = (h >>> 12) & 15
    const sr = (h >>> 10) & 3
    if ((h >>> 21) !== 0x7ff || version === 1 || layer !== 1 || br === 0 || br === 15 || sr === 3) {
      p++ // not a frame header: resync (padding or a trailing tag)
      continue
    }
    const kbps = (version === 3 ? BITRATES_V1 : BITRATES_V2)[br]
    rate = RATES[version][sr]
    const len = Math.floor(((version === 3 ? 144 : 72) * kbps * 1000) / rate) + ((h >>> 9) & 1)
    samples += version === 3 ? 1152 : 576
    p += len
  }
  return rate ? samples / rate : 0
}

/** Joins mp3 buffers: drops ID3v2 tags of the later ones so players do not stop at them. */
export const concatMp3 = (buffers) => Buffer.concat(buffers.map((b, i) => (i === 0 ? b : b.subarray(id3Length(b)))))

/**
 * Synthesises text. Returns { audio: Buffer (mp3), seconds, pieces, marks? }.
 * marks: sentence speech marks [{ time (ms from the start of the audio), value }] when withMarks is true.
 */
export async function synthesize({ client, Command, text, voiceId = 'Joanna', engine = 'neural', withMarks = false }) {
  if (!client || !Command) throw new Error('client and Command are required')
  if (!ENGINES.includes(engine)) throw new Error('Unknown Polly engine')
  if (typeof text !== 'string' || text.trim() === '') throw new Error('Nothing to narrate')
  const pieces = splitForPolly(text)
  const buffers = []
  const marks = []
  let offsetMs = 0
  for (const piece of pieces) {
    const base = { Engine: engine, VoiceId: voiceId, Text: buildSsml(piece), TextType: 'ssml' }
    const audio = await toBuffer((await client.send(new Command({ ...base, OutputFormat: 'mp3', SampleRate: '24000' }))).AudioStream)
    const seconds = mp3Duration(audio)
    if (seconds <= 0) throw new Error('Polly audio is empty or not mp3')
    if (withMarks) {
      const res = await client.send(new Command({ ...base, OutputFormat: 'json', SpeechMarkTypes: ['sentence'] }))
      for (const line of (await toBuffer(res.AudioStream)).toString('utf8').split('\n')) {
        if (!line.trim()) continue
        const m = JSON.parse(line)
        if (m.type === 'sentence') marks.push({ time: offsetMs + m.time, value: m.value })
      }
    }
    buffers.push(audio)
    offsetMs += Math.round(seconds * 1000)
  }
  const audio = concatMp3(buffers)
  return { audio, seconds: mp3Duration(audio), pieces: pieces.length, ...(withMarks ? { marks } : {}) }
}

const ts = (ms) => {
  const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`
}

/** WebVTT captions from sentence marks. Each cue ends where the next starts (or at totalSeconds). */
export function buildVtt(marks, totalSeconds) {
  const cues = marks.map((m, i) => {
    const end = i + 1 < marks.length ? marks[i + 1].time : Math.round(totalSeconds * 1000)
    return `${i + 1}\n${ts(m.time)} --> ${ts(Math.max(end, m.time + 1))}\n${m.value.replace(/\s+/g, ' ').trim()}`
  })
  return `WEBVTT\n\n${cues.join('\n\n')}\n`
}
