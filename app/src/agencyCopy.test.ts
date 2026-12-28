import { describe, expect, it } from 'vitest'
import { UPDATES } from './cmSpot'
import { HEADLINE_MAX, applyCopy } from './agencyCopy'

const items = UPDATES.slice(0, 2)
const copy = items.map((u) => ({ id: u.id, headline: 'New headline', line: 'A new line.' }))

describe('applyCopy', () => {
  it('puts the written copy on the updates and keeps links and ids', () => {
    const r = applyCopy(items, copy)
    expect(r.used).toBe(true)
    expect(r.items[0]).toMatchObject({ id: items[0].id, source: items[0].source, headline: 'New headline', blurb: 'A new line.' })
  })
  it('keeps the curated text when there is no copy', () => {
    expect(applyCopy(items, null)).toEqual({ items, used: false })
  })
  it('keeps the curated text when the copy does not match', () => {
    expect(applyCopy(items, copy.slice(0, 1)).used).toBe(false)
    expect(applyCopy(items, [{ ...copy[0], id: 'other' }, copy[1]]).used).toBe(false)
    expect(applyCopy(items, [{ ...copy[0], headline: 'x'.repeat(HEADLINE_MAX + 1) }, copy[1]]).used).toBe(false)
    expect(applyCopy(items, [{ ...copy[0], line: '' }, copy[1]]).items).toEqual(items)
  })
})
