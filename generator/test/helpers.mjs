import { readFileSync } from 'node:fs'
import { deflateRawSync, crc32 } from 'node:zlib'
import { parseCard, decodeShiftJis, stripAozora } from '../src/aozora.mjs'

const fx = (n) => new URL(`./fixtures/${n}`, import.meta.url)
export const cardHtml = () => readFileSync(fx('card628.html'), 'utf8')
export const textBytes = () => readFileSync(fx('card628-text.sjis.txt'))
export const rawText = () => decodeShiftJis(textBytes())
export const cleanText = () => stripAozora(rawText())

/** Builds a one-entry zip (deflate) in memory. */
export function makeZip(name, data, method = 8) {
  const body = method === 8 ? deflateRawSync(data) : data
  const n = Buffer.from(name)
  const local = Buffer.alloc(30)
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(method, 8)
  local.writeUInt32LE(crc32(data), 14); local.writeUInt32LE(body.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(n.length, 26)
  const cen = Buffer.alloc(46)
  cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(method, 10)
  cen.writeUInt32LE(crc32(data), 16); cen.writeUInt32LE(body.length, 20); cen.writeUInt32LE(data.length, 24); cen.writeUInt16LE(n.length, 28); cen.writeUInt32LE(0, 42)
  const cenOff = local.length + n.length + body.length
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10)
  end.writeUInt32LE(cen.length + n.length, 12); end.writeUInt32LE(cenOff, 16)
  return Buffer.concat([local, n, body, cen, n, end])
}

export const goodWork = () => ({ ...parseCard(cardHtml(), { workId: '628', currentYear: 2026 }), text: cleanText(), pinned: true })

/** A valid mp3 of n frames (MPEG1 layer III, 128 kbps, 44.1 kHz, no padding): 417 bytes, 1152 samples each. */
export function fakeMp3(frames, { id3 = false } = {}) {
  const frame = Buffer.alloc(417)
  frame.writeUInt32BE(0xfffb9000, 0)
  const tag = id3 ? Buffer.concat([Buffer.from('ID3\x03\x00\x00\x00\x00\x00\x05'), Buffer.alloc(5)]) : Buffer.alloc(0)
  return Buffer.concat([tag, ...Array.from({ length: frames }, () => frame)])
}

/** A scripted model: replies is an array of strings or functions(prompt) => string; Errors are thrown. */
export function scriptedModel(replies) {
  const calls = []
  return {
    calls,
    async complete(req) {
      calls.push(req)
      const r = replies[Math.min(calls.length - 1, replies.length - 1)]
      const v = typeof r === 'function' ? r(req) : r
      if (v instanceof Error) throw v
      return v
    },
  }
}
