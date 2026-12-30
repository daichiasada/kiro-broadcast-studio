import { Hono } from 'hono'
import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime'
import { createClient } from '@aws-amplifygen3/backend-client-js'
import events from '../shared/events.json' with { type: 'json' }
import updates from '../shared/updates.json' with { type: 'json' }
import { createHealthReader } from './health.mjs'
import { createFactoryReader } from './factory.mjs'
import { createStorageFromEnv } from './storage.mjs'
import { buildCopyPrompt, findUpdates, parseCopy } from './cmCopy.mjs'
import { envValuesToMask, redact } from '../shared/redact.mjs'

const KIRO_ROLES = {
  producer: 'Programming Kiro (Business layer: decides what airs and when, books CM slots)',
  gateway: 'Gateway Kiro (Integration layer: receives files from outside and sends the signal out)',
  ops: 'Ops Kiro (Infrastructure & Ops layer: monitoring, scaling, alerts)',
}

/** Builds the prompt from fixed catalog text only. No user free text reaches the model. */
export function buildPrompt(type, update) {
  const ev = events[type]
  const slugs = ev.fallback.map((f) => f.kiro_slug)
  return {
    system:
      'You write short speech bubbles for cute characters called Kiros who run a virtual broadcast station. ' +
      'Reply in English only. Each message is at most 25 words, friendly, and explains the impact of the event ' +
      'or the Kiro\'s response for its own IT layer. Output only JSON, no prose.',
    user:
      `Event: ${ev.label}. ${ev.description}\n` +
      (update ? `The commercial on air announces: "${update.headline}" (${update.product}). ${update.blurb}\n` : '') +
      `Characters:\n` +
      slugs.map((s) => `- ${s}: ${KIRO_ROLES[s]}`).join('\n') +
      `\nReturn JSON: {"lines":[{"kiro_slug":"<slug>","message":"<text>"}]} with exactly one line per character.`,
  }
}

/** Parses and validates model output. Returns null when it is unusable. */
export function parseLines(type, text) {
  const allowed = new Set(events[type].fallback.map((f) => f.kiro_slug))
  try {
    const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))
    const lines = json.lines
    if (!Array.isArray(lines)) return null
    const out = []
    for (const l of lines) {
      if (!allowed.has(l?.kiro_slug) || typeof l.message !== 'string') return null
      const message = l.message.trim().slice(0, 200)
      if (!message) return null
      out.push({ kiro_slug: l.kiro_slug, message })
    }
    return out.length === allowed.size ? out : null
  } catch {
    return null
  }
}

async function callBedrock(type, update) {
  const client = new BedrockRuntimeClient({ region: process.env.BEDROCK_REGION })
  const { system, user } = buildPrompt(type, update)
  const res = await client.send(
    new ConverseCommand({
      modelId: process.env.BEDROCK_MODEL_ID,
      system: [{ text: system }],
      messages: [{ role: 'user', content: [{ text: user }] }],
      inferenceConfig: { maxTokens: 400, temperature: 0.7 },
    }),
    { abortSignal: AbortSignal.timeout(7000) },
  )
  return res.output?.message?.content?.[0]?.text ?? ''
}

async function callBedrockCm(list) {
  const client = new BedrockRuntimeClient({ region: process.env.BEDROCK_REGION })
  const { system, user } = buildCopyPrompt(list)
  const res = await client.send(
    new ConverseCommand({
      modelId: process.env.BEDROCK_MODEL_ID,
      system: [{ text: system }],
      messages: [{ role: 'user', content: [{ text: user }] }],
      inferenceConfig: { maxTokens: 600, temperature: 0.6 },
    }),
    { abortSignal: AbortSignal.timeout(7000) },
  )
  return res.output?.message?.content?.[0]?.text ?? ''
}

const AB_MAX_BODY = 512
const AB_EVENTS = ['exposure', 'kiro_click', 'drill_run', 'panel_open', 'building_open', 'switch_variant', 'time_bucket']
const AB_KEYS = ['anon', 'variant', 'event', 'detail', 'tbucket', 'vw']

/** Strict allowlist. Returns a clean record or null. Unknown keys are rejected. */
export function validateAb(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return null
  if (Object.keys(b).some((k) => !AB_KEYS.includes(k))) return null
  if (typeof b.anon !== 'string' || !/^[0-9a-f]{16}$/.test(b.anon)) return null
  if (b.variant !== 'a' && b.variant !== 'b') return null
  if (typeof b.event !== 'string' || !AB_EVENTS.includes(b.event)) return null
  if (!['s', 'm', 'l'].includes(b.vw)) return null
  const rec = { anon: b.anon, variant: b.variant, event: b.event }
  if (b.detail !== undefined) {
    if (typeof b.detail !== 'string' || b.detail.length < 1 || b.detail.length > 40 || !/^[a-z0-9_:-]+$/.test(b.detail)) return null
    rec.detail = b.detail
  }
  if (b.tbucket !== undefined) {
    if (b.event !== 'time_bucket' || ![10, 30, 60, 180].includes(b.tbucket)) return null
    rec.tbucket = b.tbucket
  } else if (b.event === 'time_bucket') return null
  rec.vw = b.vw
  return rec
}

const CM_STORE_TIMEOUT_MS = 2000

/**
 * The sanitized trace of one model call (R17.12). Built only from values the handler already holds.
 * Every text passes through redact (with the environment values masked). Never logged.
 * On failure it carries the error name and status only: no stack, no partial reply.
 */
export function makeTrace(env, { template, prompt, reply, startedAt, status, error }) {
  const envValues = envValuesToMask(env)
  const trace = {
    template,
    prompt: redact(prompt, { envValues }),
    reply: error ? '' : redact(reply, { envValues }),
    latency_ms: Math.max(0, Date.now() - startedAt),
    status,
    error: error ? redact(error, { envValues }).slice(0, 60) : null,
  }
  return trace
}

const errorName = (e, unusable) => (unusable ? 'UnusableOutput' : typeof e?.name === 'string' ? e.name : 'Error')

export function createApp({ verifyUser, generate = callBedrock, generateCm = callBedrockCm, readHealth = createHealthReader(), readFactory = createFactoryReader(), storage = createStorageFromEnv(process.env), env = process.env } = {}) {
  const app = new Hono()

  // Public AWS Health events, cleaned. Needs a signed-in guest so strangers cannot use us as a proxy.
  app.get('/api/health', async (c) => {
    const jwt = c.req.header('authorization')?.replace(/^Bearer\s+/i, '')
    if (!jwt) return c.json({ error: 'Sign in first.' }, 401)
    if (!(await (verifyUser ?? defaultVerify)(jwt))) return c.json({ error: 'Invalid session.' }, 401)
    try {
      return c.json(await readHealth())
    } catch (e) {
      console.error('health failed', e?.message)
      return c.json({ error: 'AWS Health unavailable.' }, 502)
    }
  })

  // Factory state from public GitHub data: counts and a fixed text only. Same guard as /api/health.
  app.get('/api/factory', async (c) => {
    const jwt = c.req.header('authorization')?.replace(/^Bearer\s+/i, '')
    if (!jwt) return c.json({ error: 'Sign in first.' }, 401)
    if (!(await (verifyUser ?? defaultVerify)(jwt))) return c.json({ error: 'Invalid session.' }, 401)
    try {
      return c.json(await readFactory())
    } catch (e) {
      console.error('factory failed', e?.message)
      return c.json({ error: 'Factory status unavailable.' }, 502)
    }
  })

  // The ad agency's agent asks for a script. Only ids from our curated list are accepted.
  app.post('/api/cm', async (c) => {
    const jwt = c.req.header('authorization')?.replace(/^Bearer\s+/i, '')
    if (!jwt) return c.json({ error: 'Sign in first.' }, 401)
    if (!(await (verifyUser ?? defaultVerify)(jwt))) return c.json({ error: 'Invalid session.' }, 401)
    const body = await c.req.json().catch(() => null)
    const list = findUpdates(body?.updateIds)
    if (!list) return c.json({ error: 'Unknown updates.' }, 400)
    const prompt = buildCopyPrompt(list).user
    const startedAt = Date.now()
    let reply = ''
    let unusable = false
    try {
      reply = await generateCm(list)
      const items = parseCopy(list, reply)
      if (!items) {
        unusable = true
        throw new Error('Unusable script')
      }
      // Best effort: the key comes from the validated curated ids only. Storage never fails the response.
      // The wait is bounded by CM_STORE_TIMEOUT_MS so a slow S3 never delays the response.
      if (storage) {
        const ac = new AbortController()
        let timer
        const timeout = new Promise((resolve) => {
          timer = setTimeout(() => { ac.abort(); resolve('timeout') }, CM_STORE_TIMEOUT_MS)
        })
        try {
          const r = await Promise.race([storage.putScript(list.map((u) => u.id), items, { signal: ac.signal }), timeout])
          if (r === 'timeout') console.error('script store timed out')
        } catch (e) {
          console.error('script store failed', e?.name, e?.$metadata?.httpStatusCode)
        } finally {
          clearTimeout(timer)
        }
      }
      return c.json({ items, source: 'bedrock', trace: makeTrace(env, { template: 'cm_copy', prompt, reply, startedAt, status: 200 }) })
    } catch (e) {
      console.error('cm script failed', e?.name, e?.$metadata?.httpStatusCode, e?.message)
      const trace = makeTrace(env, { template: 'cm_copy', prompt, startedAt, status: 502, error: errorName(e, unusable) })
      return c.json({ error: 'AI unavailable.', trace }, 502)
    }
  })

  // A/B measurement. One JSON log line per event; read offline by scripts/ab-report.mjs. No personal data.
  app.post('/api/ab', async (c) => {
    const jwt = c.req.header('authorization')?.replace(/^Bearer\s+/i, '')
    if (!jwt) return c.json({ error: 'Sign in first.' }, 401)
    if (!(await (verifyUser ?? defaultVerify)(jwt))) return c.json({ error: 'Invalid session.' }, 401)
    const raw = await c.req.text().catch(() => '')
    if (raw.length > AB_MAX_BODY) return c.json({ error: 'Too large.' }, 413)
    let body = null
    try {
      body = JSON.parse(raw)
    } catch {
      // falls through to validation
    }
    const rec = validateAb(body)
    if (!rec) return c.json({ error: 'Bad event.' }, 400)
    console.log(JSON.stringify({ kbs: 'ab', v: 1, t: new Date().toISOString(), ...rec }))
    return c.body(null, 204)
  })

  app.post('/api/react', async (c) => {
    const jwt = c.req.header('authorization')?.replace(/^Bearer\s+/i, '')
    if (!jwt) return c.json({ error: 'Sign in first.' }, 401)
    if (!(await (verifyUser ?? defaultVerify)(jwt))) return c.json({ error: 'Invalid session.' }, 401)

    const body = await c.req.json().catch(() => null)
    const type = body?.type
    if (typeof type !== 'string' || !Object.hasOwn(events, type)) return c.json({ error: 'Unknown event.' }, 400)

    // The update comes from our own curated list. Anything else is rejected, so no outside text reaches the model.
    let update
    if (body?.updateId !== undefined) {
      update = updates.items.find((u) => u.id === body.updateId)
      if (!update) return c.json({ error: 'Unknown update.' }, 400)
    }

    const prompt = buildPrompt(type, update).user
    const startedAt = Date.now()
    let reply = ''
    let unusable = false
    try {
      reply = await generate(type, update)
      const lines = parseLines(type, reply)
      if (!lines) {
        unusable = true
        throw new Error('Unusable model output')
      }
      return c.json({ lines, source: 'bedrock', trace: makeTrace(env, { template: type, prompt, reply, startedAt, status: 200 }) })
    } catch (e) {
      // Log the provider error body, not only the message: "Forbidden" alone is not enough to debug.
      console.error('bedrock failed', e?.name, e?.$metadata?.httpStatusCode, e?.message)
      const trace = makeTrace(env, { template: type, prompt, startedAt, status: 502, error: errorName(e, unusable) })
      return c.json({ error: 'AI unavailable.', trace }, 502)
    }
  })

  return app
}

/** A request counts as signed in if the Data API accepts the token as that user. */
async function defaultVerify(jwt) {
  const db = createClient(process.env.AMPLIFY_BACKEND_URL, process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY, {
    webTokenProvider: () => jwt,
  })
  const { error } = await db.from('kiros').select('id').limit(1)
  return !error
}
