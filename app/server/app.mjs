import { Hono } from 'hono'
import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime'
import { createClient } from '@aws-amplifygen3/backend-client-js'
import events from '../shared/events.json' with { type: 'json' }
import updates from '../shared/updates.json' with { type: 'json' }
import { createHealthReader } from './health.mjs'
import { createFactoryReader } from './factory.mjs'
import { createStorageFromEnv } from './storage.mjs'
import { createFolktalesFromEnv } from './folktales.mjs'
import { buildCopyPrompt, findUpdates, parseCopy } from './cmCopy.mjs'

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

export function createApp({ verifyUser, generate = callBedrock, generateCm = callBedrockCm, readHealth = createHealthReader(), readFactory = createFactoryReader(), storage = createStorageFromEnv(process.env), folktales = createFolktalesFromEnv(process.env, storage) } = {}) {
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
    try {
      const items = parseCopy(list, await generateCm(list))
      if (!items) throw new Error('Unusable script')
      // Best effort: the key comes from the validated curated ids only. Storage never fails the response.
      try {
        await storage?.putScript(list.map((u) => u.id), items)
      } catch (e) {
        console.error('script store failed', e?.name, e?.$metadata?.httpStatusCode)
      }
      return c.json({ items, source: 'bedrock' })
    } catch (e) {
      console.error('cm script failed', e?.name, e?.$metadata?.httpStatusCode, e?.message)
      return c.json({ error: 'AI unavailable.' }, 502)
    }
  })

  // Folktale programs. Off (503) unless FOLKTALE_LAMBDA_NAME is set. Works come from a fixed allow-list, keys from a validated manifest.
  const folktaleRoute = (run) => async (c) => {
    const jwt = c.req.header('authorization')?.replace(/^Bearer\s+/i, '')
    if (!jwt) return c.json({ error: 'Sign in first.' }, 401)
    if (!(await (verifyUser ?? defaultVerify)(jwt))) return c.json({ error: 'Invalid session.' }, 401)
    if (!folktales) return c.json({ error: 'Folktale programs are off.' }, 503)
    try {
      const { code, body } = await run(c)
      return c.json(body, code)
    } catch (e) {
      console.error('folktale failed', e?.name, e?.$metadata?.httpStatusCode)
      return c.json({ error: 'Folktale service unavailable.' }, 502)
    }
  }
  app.post('/api/folktales/:workId/jobs', folktaleRoute((c) => folktales.start(c.req.param('workId'))))
  app.get('/api/folktales/:workId/status', folktaleRoute((c) => folktales.status(c.req.param('workId'))))
  app.get('/api/folktales/:workId/review', folktaleRoute((c) => folktales.review(c.req.param('workId'))))
  app.get('/api/folktales/:workId/media', folktaleRoute((c) => folktales.media(c.req.param('workId'), c.req.query('part'), c.req.query('type'), c.req.query('name'))))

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

    try {
      const lines = parseLines(type, await generate(type, update))
      if (!lines) throw new Error('Unusable model output')
      return c.json({ lines, source: 'bedrock' })
    } catch (e) {
      // Log the provider error body, not only the message: "Forbidden" alone is not enough to debug.
      console.error('bedrock failed', e?.name, e?.$metadata?.httpStatusCode, e?.message)
      return c.json({ error: 'AI unavailable.' }, 502)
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
