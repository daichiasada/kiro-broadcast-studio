import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseCard, LicenseError, stripAozora, readZipTxt, fetchWork, cardUrlFor, isPinnedWork, decodeShiftJis } from '../src/aozora.mjs'
import { cardHtml, textBytes, makeZip, rawText } from './helpers.mjs'

test('parses the card and records the audit fields', () => {
  const c = parseCard(cardHtml(), { workId: '628', currentYear: 2026 })
  assert.equal(c.title, 'ごん狐')
  assert.equal(c.author, '新美 南吉')
  assert.equal(c.authorDeathYear, 1943)
  assert.equal(c.copyrightField, 'not-listed')
  assert.equal(c.cardUrl, 'https://www.aozora.gr.jp/cards/000121/card628.html')
  assert.equal(c.zipName, '628_ruby_649.zip')
})

test('"なし" in the download table is not mistaken for the copyright field', () => {
  assert.match(cardHtml(), /<td>なし<\/td>/)
  assert.equal(parseCard(cardHtml(), { workId: '628', currentYear: 2026 }).copyrightField, 'not-listed')
})

test('accepts an explicit copyright row of なし and records it', () => {
  const html = cardHtml().replace('<tr></tr>', '<tr><td class="header">著作権フラグ：</td><td>なし</td></tr>')
  assert.equal(parseCard(html, { workId: '628', currentYear: 2026 }).copyrightField, 'なし')
})

test('rejects when the copyright field is not なし', () => {
  const html = cardHtml().replace('<tr></tr>', '<tr><td class="header">著作権フラグ：</td><td>あり</td></tr>')
  assert.throws(() => parseCard(html, { workId: '628', currentYear: 2026 }), LicenseError)
})

test('rejects authors who died less than 70 full years ago (life plus 70)', () => {
  const html = cardHtml()
  assert.throws(() => parseCard(html, { workId: '628', currentYear: 2013 }), LicenseError) // 1943 + 70 = 2013: still protected
  assert.equal(parseCard(html, { workId: '628', currentYear: 2014 }).authorDeathYear, 1943)
  const modern = html.replace('1943-03-22', '1990-01-01')
  assert.throws(() => parseCard(modern, { workId: '628', currentYear: 2026 }), LicenseError)
})

test('rejects a card without a death year', () => {
  assert.throws(() => parseCard(cardHtml().replace('1943-03-22', ''), { workId: '628', currentYear: 2026 }), LicenseError)
})

test('only pinned work IDs are accepted; no free-form URLs', () => {
  assert.equal(isPinnedWork('628'), true)
  for (const bad of ['629', '', '628/../1', 'https://evil.example/x', 628, '__proto__', 'constructor']) {
    assert.throws(() => cardUrlFor(bad), Error, String(bad))
  }
})

test('strips ruby, ｜, annotations, legend and footer', () => {
  const t = stripAozora(rawText())
  assert.ok(t.includes('これは、私が小さいときに'))
  assert.ok(!/[《》｜［］＃]/.test(t))
  assert.ok(!t.includes('底本'))
  assert.ok(!t.includes('テキスト中に現れる記号'))
  assert.ok(t.includes('ごんは、ばたりとたおれました') || t.includes('ばたりとたおれました'))
  assert.equal(stripAozora('題\n作者\n\n｜青空《あおぞら》が、［＃「が」に傍点］ある。※［＃「口＋世」、U+5578、1-1］\n'), '青空が、ある。啸')
})

test('reads a zip, decodes Shift_JIS', () => {
  for (const method of [8, 0]) {
    const zip = makeZip('x.txt', textBytes(), method)
    assert.deepEqual(readZipTxt(zip), textBytes())
  }
  assert.throws(() => readZipTxt(Buffer.from('nope')))
  assert.throws(() => readZipTxt(makeZip('x.bin', Buffer.from('a'))))
  assert.ok(decodeShiftJis(textBytes()).startsWith('ごん狐'))
})

function fakeFetch(map) {
  const seen = []
  const f = async (url, opts) => {
    seen.push({ url, opts })
    const body = map[url]
    if (!body) return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) }
    return { ok: true, status: 200, arrayBuffer: async () => body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength) }
  }
  f.seen = seen
  return f
}

test('fetchWork fetches the card and the pinned zip only, on www.aozora.gr.jp', async () => {
  const f = fakeFetch({
    'https://www.aozora.gr.jp/cards/000121/card628.html': Buffer.from(cardHtml()),
    'https://www.aozora.gr.jp/cards/000121/files/628_ruby_649.zip': makeZip('gongitsune.txt', textBytes()),
  })
  const w = await fetchWork({ workId: '628', fetchImpl: f, currentYear: 2026 })
  assert.equal(w.pinned, true)
  assert.equal(w.title, 'ごん狐')
  assert.ok(w.text.length > 3000)
  assert.deepEqual(f.seen.map((s) => new URL(s.url).hostname), ['www.aozora.gr.jp', 'www.aozora.gr.jp'])
  assert.ok(f.seen.every((s) => s.opts.redirect === 'error'))
})

test('fetchWork refuses an unpinned id and a failed license without fetching text', async () => {
  const f = fakeFetch({ 'https://www.aozora.gr.jp/cards/000121/card628.html': Buffer.from(cardHtml().replace('1943-03-22', '2001-01-01')) })
  await assert.rejects(fetchWork({ workId: '1', fetchImpl: f, currentYear: 2026 }))
  assert.equal(f.seen.length, 0)
  await assert.rejects(fetchWork({ workId: '628', fetchImpl: f, currentYear: 2026 }), LicenseError)
  assert.equal(f.seen.length, 1)
})

test('fetchWork rejects a card that points to another text file', async () => {
  const f = fakeFetch({ 'https://www.aozora.gr.jp/cards/000121/card628.html': Buffer.from(cardHtml().replace('628_ruby_649.zip', '999_ruby_1.zip')) })
  await assert.rejects(fetchWork({ workId: '628', fetchImpl: f, currentYear: 2026 }), /different text file/)
})
