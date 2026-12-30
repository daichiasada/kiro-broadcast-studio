import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { isReadableKey } from './folktales.mjs'

export const SCRIPT_MAX_BYTES = 256 * 1024
export const SCREENSHOT_MAX_BYTES = 6 * 1024 * 1024
export const PRESIGN_MAX_SECONDS = 3600
const MAX_IDS = 3
const MAX_ID_LENGTH = 64
const ID_RE = /^[a-z0-9-]+$/
const SLUG_RE = /^[a-z0-9-]{1,40}$/
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

/** Builds the object key for a CM script. Only validated curated ids end up in the key. */
export function scriptKey(updateIds) {
  if (!Array.isArray(updateIds) || updateIds.length < 1 || updateIds.length > MAX_IDS) throw new Error('Invalid script ids')
  for (const id of updateIds) {
    if (typeof id !== 'string' || id.length > MAX_ID_LENGTH || !ID_RE.test(id)) throw new Error('Invalid script id')
  }
  return `scripts/cm/${[...updateIds].sort().join('-')}.json`
}

/** Builds the object key for a CI screenshot. No free text is allowed in the key. */
export function screenshotKey(pr, name) {
  if (!Number.isSafeInteger(pr) || pr <= 0) throw new Error('Invalid pull request number')
  if (typeof name !== 'string') throw new Error('Invalid screenshot name')
  const m = /^(before|after)-(.+)$/.exec(name)
  if (!m || !SLUG_RE.test(m[2])) throw new Error('Invalid screenshot name')
  return `screenshots/pr-${pr}/${name}.png`
}

function isPng(bytes) {
  return bytes.length >= PNG_MAGIC.length && PNG_MAGIC.every((b, i) => bytes[i] === b)
}

/** Storage with injectable S3 client and presigner so tests never touch AWS. */
export function createStorage({ client, bucket, presign = getSignedUrl }) {
  if (!client || !bucket) throw new Error('client and bucket are required')

  return {
    async putScript(updateIds, items) {
      const Key = scriptKey(updateIds)
      const Body = JSON.stringify(items)
      if (Buffer.byteLength(Body) > SCRIPT_MAX_BYTES) throw new Error('Script too large')
      await client.send(new PutObjectCommand({
        Bucket: bucket, Key, Body, ContentType: 'application/json', ServerSideEncryption: 'AES256',
      }))
      return Key
    },

    async getScript(updateIds) {
      const Key = scriptKey(updateIds)
      try {
        const res = await client.send(new GetObjectCommand({ Bucket: bucket, Key }))
        return JSON.parse(await res.Body.transformToString())
      } catch (e) {
        if (e?.name === 'NoSuchKey') return null
        throw e
      }
    },

    async putScreenshot(pr, name, bytes) {
      const Key = screenshotKey(pr, name)
      if (!(bytes instanceof Uint8Array) || !isPng(bytes)) throw new Error('Not a PNG')
      if (bytes.length > SCREENSHOT_MAX_BYTES) throw new Error('Screenshot too large')
      await client.send(new PutObjectCommand({
        Bucket: bucket, Key, Body: bytes, ContentType: 'image/png', ServerSideEncryption: 'AES256',
      }))
      return Key
    },

    async presignScreenshotGet(pr, name, expiresIn = 300) {
      const Key = screenshotKey(pr, name)
      if (!Number.isInteger(expiresIn) || expiresIn < 1 || expiresIn > PRESIGN_MAX_SECONDS) throw new Error('Invalid expiry')
      return presign(client, new GetObjectCommand({ Bucket: bucket, Key }), { expiresIn })
    },

    /** Reads manifest.json, job.json or work/{source,chunks,metadata,translation,parts}.json of a folktale. Other keys are refused. Returns null when missing. */
    async getFolktaleJson(Key) {
      if (!isReadableKey(Key) || !Key.endsWith('.json')) throw new Error('Invalid folktale key')
      try {
        const res = await client.send(new GetObjectCommand({ Bucket: bucket, Key }))
        return JSON.parse(await res.Body.transformToString())
      } catch (e) {
        if (e?.name === 'NoSuchKey' || e instanceof SyntaxError) return null
        throw e
      }
    },

    /** Short-lived GET URL for one folktale key. The caller must take the key from a validated manifest. */
    async presignFolktaleGet(Key, expiresIn = 900) {
      if (!isReadableKey(Key)) throw new Error('Invalid folktale key')
      if (!Number.isInteger(expiresIn) || expiresIn < 1 || expiresIn > PRESIGN_MAX_SECONDS) throw new Error('Invalid expiry')
      return presign(client, new GetObjectCommand({ Bucket: bucket, Key }), { expiresIn })
    },
  }
}

/**
 * Returns null when S3_BUCKET_NAME is unset, so local dev and previews keep working.
 * UNVERIFIED: the variable name the Amplify s3 integration injects. The owner maps it to S3_BUCKET_NAME.
 */
export function createStorageFromEnv(env) {
  const bucket = env?.S3_BUCKET_NAME
  if (!bucket) return null
  const region = env.S3_REGION || env.AWS_REGION || 'ap-northeast-1'
  return createStorage({ client: new S3Client({ region }), bucket })
}
