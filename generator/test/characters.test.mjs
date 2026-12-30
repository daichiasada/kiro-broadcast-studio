import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadGhost, buildCharacter, buildCharacterSet, validateCharacter, slugify, ACCENTS } from '../src/characters.mjs'

const ghost = loadGhost()

test('loads the ghost from the app source', () => {
  assert.ok(ghost.body.startsWith('M '))
  assert.equal(ghost.eyes.length, 2)
})

test('is deterministic and keeps the body white and unchanged, eyes black', () => {
  const a = buildCharacter('Gon the Fox', ghost)
  assert.deepEqual(a, buildCharacter('Gon the Fox', ghost))
  assert.equal(a.slug, 'gon-the-fox')
  assert.ok(a.svg.includes(`<path d="${ghost.body}" fill="#ffffff"/>`))
  assert.ok(ACCENTS.includes(a.palette.accent))
  assert.equal(a.props.length, 2)
  assert.notEqual(a.props[0], a.props[1])
  validateCharacter(a, ghost)
})

test('the accent appears on props only, never on the body', () => {
  const a = buildCharacter('Hyoju', ghost)
  assert.ok(!new RegExp(`<path d="${ghost.body}"[^>]*${a.palette.accent}`).test(a.svg))
  assert.ok(a.svg.includes(a.palette.accent))
})

test('builds a unique, valid set for many names', () => {
  const set = buildCharacterSet([{ name: 'Gon the Fox', description: 'x' }, { name: 'Gon the Fox', description: 'y' }, { name: 'Hyoju', description: 'z' }, { name: 'Old Mohei', description: 'w' }], ghost)
  assert.equal(new Set(set.map((c) => c.slug)).size, 4)
  assert.ok(set.every((c) => c.svg.includes(`<title>${c.slug}</title>`)))
})

test('validation rejects brand and safety violations', () => {
  const a = buildCharacter('Gon', ghost)
  const bad = (svg, re) => assert.throws(() => validateCharacter({ ...a, svg }, ghost), re)
  bad(a.svg.replace(ghost.body, ghost.body + ' Z'), /body path/)
  bad(a.svg.replace('</svg>', '<text>AWS</text></svg>'), /forbidden/)
  bad(a.svg.replace('</svg>', '<image href="https://x"/></svg>'), /forbidden/)
  bad(a.svg.replace('</svg>', '<circle onclick="x()"/></svg>'), /link or handler/)
  bad(a.svg.replace('</svg>', '<circle fill="#790ecb"/></svg>'), /unexpected colour/)
  bad(a.svg.replace('<title>gon</title>', '<title>AWS Lambda</title>').replace('</svg>', '<g id="aws"/></svg>'), /brand text/)
  assert.throws(() => validateCharacter({ ...a, palette: { ...a.palette, accent: '#ff9900' } }, ghost), /accent/)
  assert.throws(() => buildCharacter('???', ghost), /usable letters/)
  assert.equal(slugify('Old Mohei!'), 'old-mohei')
})
