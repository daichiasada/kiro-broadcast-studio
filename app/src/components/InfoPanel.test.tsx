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

describe('InfoPanel AWS Health card (R16.19)', () => {
  const health = {
    state: 'elsewhere' as const,
    text: 'Events elsewhere',
    events: [{ id: 'e1', regionCode: 'us-east-1', regionName: 'N. Virginia', service: 'ec2', serviceName: 'Amazon EC2', summary: '', headline: '', message: '', level: 'info', startedAt: 0 }],
  }
  it('lists the public events on the AWS Health tile card', () => {
    const html = renderToStaticMarkup(<InfoPanel slug="svc:health" onClose={() => {}} health={health as never} />)
    expect(html).toContain('AWS Health (public events)')
    expect(html).toContain('Amazon EC2')
    expect(html).toContain('Only an alert in the home Region')
  })
  it('does not list them on another tile card', () => {
    const html = renderToStaticMarkup(<InfoPanel slug="svc:bedrock" onClose={() => {}} health={health as never} />)
    expect(html).not.toContain('Amazon EC2')
  })
})
