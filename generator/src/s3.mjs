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
