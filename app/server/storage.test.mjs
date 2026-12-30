import { describe, expect, it } from 'vitest'
import { createStorage, createStorageFromEnv, screenshotKey, scriptKey } from './storage.mjs'

const fakeClient = (respond = async () => ({})) => {
  const sent = []
  return { sent, send: async (cmd) => { sent.push(cmd); return respond(cmd) } }
}
const png = (n = 16) => {
  const b = new Uint8Array(n)
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  return b
}

describe('key builders', () => {
  it('builds sorted script keys', () => {
    expect(scriptKey(['b-2', 'a-1'])).toBe('scripts/cm/a-1~b-2.json')
  })
  it('gives different id sets different keys even when ids contain dashes', () => {
    expect(scriptKey(['a-b', 'c'])).not.toBe(scriptKey(['a', 'b-c']))
    expect(scriptKey(['a-b-c'])).not.toBe(scriptKey(['a', 'b', 'c']))
  })
  it('rejects bad script ids', () => {
    for (const bad of [[], ['A'], ['a/b'], ['../x'], ['a b'], [1], 'a', ['a', 'b', 'c', 'd'], ['a'.repeat(65)]]) {
      expect(() => scriptKey(bad)).toThrow()
    }
  })
  it('builds screenshot keys', () => {
    expect(screenshotKey(12, 'before-home')).toBe('screenshots/pr-12/before-home.png')
  })
  it('rejects bad screenshot input', () => {
    for (const [pr, name] of [[0, 'after-x'], [-1, 'after-x'], [1.5, 'after-x'], ['1', 'after-x'], [1, 'during-x'], [1, 'after-X'], [1, 'after-../x'], [1, 'after-'], [1, `after-${'a'.repeat(41)}`]]) {
      expect(() => screenshotKey(pr, name)).toThrow()
    }
  })
})

describe('storage', () => {
  it('putScript passes the abort signal to the client', async () => {
    const calls = []
    const client = { send: async (cmd, opts) => { calls.push(opts) } }
    const ac = new AbortController()
    await createStorage({ client, bucket: 'b' }).putScript(['x-1'], [{ a: 1 }], { signal: ac.signal })
    expect(calls[0]).toEqual({ abortSignal: ac.signal })
  })
  it('putScript sends the right command', async () => {
    const client = fakeClient()
    await createStorage({ client, bucket: 'b' }).putScript(['x-1'], [{ a: 1 }])
    expect(client.sent[0].input).toMatchObject({
      Bucket: 'b', Key: 'scripts/cm/x-1.json', ContentType: 'application/json', ServerSideEncryption: 'AES256',
    })
  })
  it('rejects oversized scripts', async () => {
    const client = fakeClient()
    await expect(createStorage({ client, bucket: 'b' }).putScript(['x'], ['y'.repeat(300 * 1024)])).rejects.toThrow()
    expect(client.sent).toHaveLength(0)
  })
  it('getScript parses and maps NoSuchKey to null', async () => {
    const ok = fakeClient(async () => ({ Body: { transformToString: async () => '[1]' } }))
    expect(await createStorage({ client: ok, bucket: 'b' }).getScript(['x'])).toEqual([1])
    const missing = fakeClient(async () => { throw Object.assign(new Error('n'), { name: 'NoSuchKey' }) })
    expect(await createStorage({ client: missing, bucket: 'b' }).getScript(['x'])).toBeNull()
    const denied = fakeClient(async () => { throw Object.assign(new Error('n'), { name: 'AccessDenied' }) })
    await expect(createStorage({ client: denied, bucket: 'b' }).getScript(['x'])).rejects.toThrow()
  })
  it('putScreenshot checks PNG magic and size', async () => {
    const client = fakeClient()
    const s = createStorage({ client, bucket: 'b' })
    await s.putScreenshot(3, 'after-home', png())
    expect(client.sent[0].input).toMatchObject({ Key: 'screenshots/pr-3/after-home.png', ContentType: 'image/png', ServerSideEncryption: 'AES256' })
    await expect(s.putScreenshot(3, 'after-home', new Uint8Array([1, 2, 3]))).rejects.toThrow()
    await expect(s.putScreenshot(3, 'after-home', png(6 * 1024 * 1024 + 1))).rejects.toThrow()
  })
  it('presigns GET only, with expiry capped', async () => {
    const calls = []
    const presign = async (_c, cmd, opts) => { calls.push([cmd.input, opts]); return 'https://signed' }
    const s = createStorage({ client: fakeClient(), bucket: 'b', presign })
    expect(await s.presignScreenshotGet(3, 'before-home', 600)).toBe('https://signed')
    expect(calls[0][0]).toMatchObject({ Bucket: 'b', Key: 'screenshots/pr-3/before-home.png' })
    expect(calls[0][1]).toEqual({ expiresIn: 600 })
    await expect(s.presignScreenshotGet(3, 'before-home', 3601)).rejects.toThrow()
  })
})

describe('createStorageFromEnv', () => {
  it('returns null without a bucket', () => {
    expect(createStorageFromEnv({})).toBeNull()
    expect(createStorageFromEnv(undefined)).toBeNull()
  })
  it('returns storage with a bucket', () => {
    expect(createStorageFromEnv({ S3_BUCKET_NAME: 'b' })).toHaveProperty('putScript')
  })
})
