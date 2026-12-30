import { describe, expect, it } from 'vitest'
import { envValuesToMask, redact } from './redact.mjs'

const M = '[redacted]'

describe('redact', () => {
  it('masks emails, including guest addresses', () => {
    expect(redact('mail me at jane.doe@example.com now')).toBe(`mail me at ${M} now`)
    expect(redact('guest-0b6f6a1e-3c1d-4f6e-9a77-0d2f1c9e8b11@guest.example.com')).toBe(M)
  })
  it('masks UUIDs and owner ids', () => {
    expect(redact('owner 0b6f6a1e-3c1d-4f6e-9a77-0d2f1c9e8b11 ok')).toBe(`owner ${M} ok`)
  })
  it('masks JWTs and Bearer tokens', () => {
    const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTYifQ.abcDEF123_-xyz'
    expect(redact(`token ${jwt} end`)).toBe(`token ${M} end`)
    expect(redact('Authorization: Bearer abcdef1234567890')).toBe(`Authorization: ${M}`)
  })
  it('masks AWS access key ids', () => {
    expect(redact('key AKIAIOSFODNN7EXAMPLE')).toBe(`key ${M}`)
    expect(redact('key ASIAIOSFODNN7EXAMPLE')).toBe(`key ${M}`)
  })
  it('masks 40 character secret-looking strings', () => {
    expect(redact('s wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY e')).toBe(`s ${M} e`)
  })
  it('masks the account id inside an ARN', () => {
    expect(redact('arn:aws:iam::123456789012:role/x')).toBe(`arn:aws:iam::${M}:role/x`)
  })
  it('masks IPv4 addresses', () => {
    expect(redact('from 192.168.10.4 today')).toBe(`from ${M} today`)
  })
  it('masks env values but keeps names and short values', () => {
    expect(redact('region is ap-northeast-1!', { envValues: ['ap-northeast-1', 'x'] })).toBe(`region is ${M}!`)
    expect(redact('x marks', { envValues: ['x'] })).toBe('x marks')
  })
  it('leaves ordinary text, model ids, update ids and program ids alone', () => {
    for (const t of [
      'Gateway Kiro receives the file.',
      'jp.amazon.nova-2-lite-v1:0',
      'kiro-enterprise-mgmt',
      'v-kiro-crew-intro',
      'Version 0.16 shipped, 3 items, 12:30',
      'abcdefghijabcdefghijabcdefghijabcdefghij',
    ]) {
      expect(redact(t)).toBe(t)
    }
  })
  it('handles non strings', () => {
    expect(redact(undefined)).toBe('')
    expect(redact(42)).toBe('42')
  })
})

describe('envValuesToMask', () => {
  it('excludes BEDROCK_MODEL_ID', () => {
    expect(envValuesToMask({ BEDROCK_MODEL_ID: 'm', A: 'secretvalue', B: undefined })).toEqual(['secretvalue'])
  })
})
