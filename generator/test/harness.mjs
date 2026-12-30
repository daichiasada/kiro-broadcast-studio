// Mocks for the handler tests: in-memory S3, Aozora fetch, scripted Bedrock model, Polly, Lambda and renderer.
// No AWS call is made and no credentials are used.
import { cardHtml, textBytes, makeZip, fakeMp3 } from './helpers.mjs'
import { createHandler } from '../handler.mjs'
import { createJobStore, createS3JobStore } from '../src/store.mjs'
import { createFolktaleReader, createFolktaleWriter } from '../src/s3.mjs'

export const JOB_ID = '11111111-2222-4333-8444-555555555555'
export const WORK = '628'

export class PutCmd { constructor(input) { this.input = input } }
export class GetCmd { constructor(input) { this.input = input } }
export class HeadCmd { constructor(input) { this.input = input } }
export class PollyCmd { constructor(input) { this.input = input } }
export class InvokeCmd { constructor(input) { this.input = input } }

export function fakeS3() {
  const objects = new Map()
  const puts = []
  const gets = []
  return {
    objects, puts, gets,
    async send(cmd) {
      const { Key, Body } = cmd.input
      if (cmd instanceof PutCmd) {
        puts.push(Key)
        objects.set(Key, Buffer.isBuffer(Body) ? Body : Buffer.from(Body))
        return {}
      }
      gets.push(Key)
      if (!objects.has(Key)) throw Object.assign(new Error('missing'), { name: cmd instanceof HeadCmd ? 'NotFound' : 'NoSuchKey' })
      return cmd instanceof HeadCmd ? {} : { Body: objects.get(Key) }
    },
    json: (key) => JSON.parse(objects.get(key).toString('utf8')),
  }
}

export function fakeFetch() {
  const files = {
    'https://www.aozora.gr.jp/cards/000121/card628.html': Buffer.from(cardHtml()),
    'https://www.aozora.gr.jp/cards/000121/files/628_ruby_649.zip': makeZip('gongitsune.txt', textBytes()),
  }
  const seen = []
  const f = async (url) => {
    seen.push(url)
    const body = files[url]
    return body ? { ok: true, status: 200, arrayBuffer: async () => body } : { ok: false, status: 404 }
  }
  f.seen = seen
  return f
}

/** Scripted Bedrock: answers the metadata prompt and translates every chunk it is given into plausible English. */
export function fakeModel({ failTranslationFor = null } = {}) {
  const calls = []
  return {
    calls,
    async complete({ system, prompt }) {
      calls.push({ system, prompt })
      if (system.includes('analyse a Japanese folktale')) {
        return JSON.stringify({
          genre: 'Folk tale',
          summary: 'A lonely little fox plays tricks on a village, then tries to make amends.',
          characters: [
            { name: 'Gon the Fox', nameJa: 'ごん', description: 'A lonely little fox who loves to play tricks.' },
            { name: 'Hyoju', nameJa: '兵十', description: 'A farmer who lives by the river with his mother.' },
            { name: 'The Villagers', nameJa: '村人', description: 'Neighbours who live in the village by the forest.' },
          ],
        })
      }
      const batch = JSON.parse(/<chunks>\n([\s\S]*)\n<\/chunks>/.exec(prompt)[1])
      if (failTranslationFor !== null && batch.some((b) => b.id === failTranslationFor)) return JSON.stringify(batch.map((b) => ({ id: b.id, en: 'ok' })))
      return JSON.stringify(batch.map((b) => ({ id: b.id, en: `Gon the Fox watched the village and ${'thought about the little things that happen by the river. '.repeat(Math.ceil(b.ja.length / 12))}`.trim() })))
    },
  }
}

/** Polly: audio length grows with the text (one 417-byte frame is about 26 ms); sentence marks every sentence. */
export function fakePolly({ secondsPerChar = 0.06 } = {}) {
  const calls = []
  return {
    calls,
    client: {
      async send(cmd) {
        calls.push(cmd.input)
        const text = /<speak>([\s\S]*)<\/speak>/.exec(cmd.input.Text)[1]
        if (cmd.input.OutputFormat === 'json') {
          let t = 0
          const lines = (text.match(/[^.!?]+[.!?]*/g) ?? []).filter((s) => s.trim()).map((s) => {
            const line = JSON.stringify({ time: Math.round(t * 1000), type: 'sentence', value: s.trim() })
            t += s.length * secondsPerChar
            return line
          })
          return { AudioStream: Buffer.from(lines.join('\n') + '\n') }
        }
        return { AudioStream: fakeMp3(Math.max(2, Math.round((text.length * secondsPerChar) / 0.026))) }
      },
    },
    Command: PollyCmd,
  }
}

export function fakeLambda() {
  const invokes = []
  return {
    invokes,
    client: { async send(cmd) { invokes.push(JSON.parse(cmd.input.Payload.toString())); return { StatusCode: 202 } } },
    Command: InvokeCmd,
    functionName: 'folktale-generator',
  }
}

export function fakeRenderer() {
  const calls = []
  const fn = async (args) => {
    calls.push(args)
    return { video: Buffer.from(`mp4-part-${args.part.n}`), loudness: { target: { I: -24 } } }
  }
  fn.calls = calls
  return fn
}

export function makeEnv(over = {}) {
  const s3 = fakeS3()
  const s3deps = { client: s3, bucket: 'test-bucket', PutCommand: PutCmd, GetCommand: GetCmd, HeadCommand: HeadCmd }
  const reader = createFolktaleReader({ client: s3, bucket: 'b', Command: GetCmd, HeadCommand: HeadCmd })
  const writer = createFolktaleWriter({ client: s3, bucket: 'b', Command: PutCmd })
  const deps = {
    s3: s3deps, model: fakeModel(), polly: fakePolly(), lambda: fakeLambda(), renderPart: fakeRenderer(), fetchImpl: fakeFetch(),
    store: createJobStore({ fallback: createS3JobStore({ reader, writer }) }), currentYear: 2026, sleep: async () => {},
    ...over,
  }
  const handler = createHandler(deps)
  /** Runs the pipeline like Lambda would: each self-invoke payload becomes the next event. Returns every result. */
  const run = async (first, { max = 200, context } = {}) => {
    const results = []
    const queue = [first]
    while (queue.length && results.length < max) {
      results.push(await handler(queue.shift(), context))
      while (deps.lambda.invokes.length) queue.push(deps.lambda.invokes.shift())
    }
    return results
  }
  return { s3, deps, handler, run }
}
