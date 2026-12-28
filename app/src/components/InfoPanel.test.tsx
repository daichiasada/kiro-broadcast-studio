import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { KIROS } from '../catalog'
import { personaLine } from '../persona'
import { InfoPanel } from './InfoPanel'

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;')

describe('InfoPanel (R15.18)', () => {
  it('shows role, layer and the persona line for every Kiro', () => {
    for (const k of KIROS) {
      const html = renderToStaticMarkup(<InfoPanel slug={k.slug} onClose={() => {}} />)
      expect(html).toContain(esc(k.role))
      expect(html).toContain(esc(k.layer))
      expect(html).toContain(esc(personaLine(k)))
    }
  })
})
