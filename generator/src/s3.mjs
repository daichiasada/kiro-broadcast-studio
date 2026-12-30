// S3 writer for generated media. The client and PutObjectCommand are injected. Refuses any key outside programs/folktales/.
import { CONTENT_TYPES, isFolktaleKey } from './keys.mjs'

export const MAX_BYTES = {
  json: 1024 * 1024,
  vtt: 2 * 1024 * 1024,
  svg: 1024 * 1024,
  png: 10 * 1024 * 1024,
  mp3: 200 * 1024 * 1024,
  mp4: 2 * 1024 * 1024 * 1024,
}

export function createFolktaleWriter({ client, bucket, Command }) {
  if (!client || !bucket || !Command) throw new Error('client, bucket and Command are required')
  return {
    /** Writes one object. Returns the key (never a URL). */
    async put(key, body) {
      if (!isFolktaleKey(key)) throw new Error('Refusing to write outside programs/folktales/')
      const ext = key.slice(key.lastIndexOf('.') + 1)
      const bytes = typeof body === 'string' ? Buffer.byteLength(body) : body?.length
      if (!Number.isInteger(bytes) || bytes <= 0) throw new Error('Empty or invalid body')
      if (bytes > MAX_BYTES[ext]) throw new Error(`Object too large for .${ext}`)
      await client.send(new Command({
        Bucket: bucket, Key: key, Body: body, ContentType: CONTENT_TYPES[ext], ServerSideEncryption: 'AES256',
      }))
      return key
    },
  }
}

async function bodyToBuffer(body) {
  if (typeof body === 'string') return Buffer.from(body)
  if (body instanceof Uint8Array) return Buffer.from(body)
  if (body && typeof body.transformToByteArray === 'function') return Buffer.from(await body.transformToByteArray())
  throw new Error('Unreadable S3 body')
}

/** Reader for the same prefix. get() returns a Buffer, or null when the object does not exist. */
export function createFolktaleReader({ client, bucket, Command, HeadCommand }) {
  if (!client || !bucket || !Command) throw new Error('client, bucket and Command are required')
  return {
    async get(key) {
      if (!isFolktaleKey(key)) throw new Error('Refusing to read outside programs/folktales/')
      try {
        const res = await client.send(new Command({ Bucket: bucket, Key: key }))
        return await bodyToBuffer(res.Body)
      } catch (e) {
        if (e?.name === 'NoSuchKey' || e?.$metadata?.httpStatusCode === 404) return null
        throw e
      }
    },
    async getJson(key) {
      const b = await this.get(key)
      return b === null ? null : JSON.parse(b.toString('utf8'))
    },
    /** Uses HeadObject when HeadCommand is given (no download of large videos), else GetObject. */
    async exists(key) {
      if (!HeadCommand) return (await this.get(key)) !== null
      if (!isFolktaleKey(key)) throw new Error('Refusing to read outside programs/folktales/')
      try {
        await client.send(new HeadCommand({ Bucket: bucket, Key: key }))
        return true
      } catch (e) {
        if (e?.name === 'NotFound' || e?.name === 'NoSuchKey' || e?.$metadata?.httpStatusCode === 404) return false
        throw e
      }
    },
  }
}
