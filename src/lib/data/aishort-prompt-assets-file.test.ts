import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { AiShortPromptAsset } from './aishort-prompt-assets'

const DATA_PATH = join(process.cwd(), 'public/data/aishort-prompt-assets.json')
const REQUIRED_CATEGORY_CODES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L']
const REMOVED_NOTICE = 'Note: this entry only aggregates public metadata and a summary; it does not include the full prompt body.'

function readAssets(): AiShortPromptAsset[] {
  return JSON.parse(readFileSync(DATA_PATH, 'utf-8')) as AiShortPromptAsset[]
}

describe('curated AiShort prompt asset file', () => {
  it('keeps exactly 30 synthesized prompt assets', () => {
    const assets = readAssets()

    expect(assets).toHaveLength(30)
  })

  it('covers all primary taxonomy domains', () => {
    const assets = readAssets()
    const codes = new Set(assets.map((asset) => asset.categoryCode))

    for (const code of REQUIRED_CATEGORY_CODES) {
      expect(codes.has(code)).toBe(true)
    }
  })

  it('contains usable prompt bodies and no removed generated notice', () => {
    const assets = readAssets()

    for (const asset of assets) {
      expect(asset.content).not.toContain(REMOVED_NOTICE)
      expect(asset.content).toContain('You are')
      expect(asset.content).toContain('Output format')
      expect(asset.content.length).toBeGreaterThan(220)
    }
  })
})
