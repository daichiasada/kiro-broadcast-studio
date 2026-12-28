import { describe, expect, it } from 'vitest'
import { KIRO_TRADEMARK_NOTICE } from './brand'
import logoSource from '../../media/src/brand/KiroLogo.tsx?raw'
import brandSteering from '../../.kiro/steering/brand.md?raw'

describe('trademark notice (R15.19)', () => {
  it('equals the notice in media/src/brand/KiroLogo.tsx', () => {
    const m = logoSource.match(/KIRO_TRADEMARK_NOTICE\s*=\s*\n?\s*'([^']+)'/)
    expect(m).not.toBeNull()
    expect(KIRO_TRADEMARK_NOTICE).toBe(m![1])
  })

  it('matches the quoted text in .kiro/steering/brand.md', () => {
    expect(brandSteering).toContain(`"${KIRO_TRADEMARK_NOTICE}"`)
  })
})
