import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadAishortAssets, resetAishortCacheForTests } from './aishort-prompt-assets'

const COPYRIGHT_NOTICE = 'Note: this entry only aggregates public metadata and a summary; it does not include the full prompt body.'

describe('loadAishortAssets', () => {
  beforeEach(() => {
    resetAishortCacheForTests()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('removes generated copyright notice from asset content', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve([
            {
              id: 'aishort-test',
              categoryCode: 'A',
              categoryName: 'Content & Writing',
              secondaryName: 'General Polish / Rewrite',
              title: 'Test Asset',
              content: `Title\nSummary: test content\n${COPYRIGHT_NOTICE}`,
              tags: ['writing'],
              score: 1,
              qualityTier: 'Usable asset',
              link: 'https://example.com',
              language: 'English',
            },
          ]),
      }),
    )

    const assets = await loadAishortAssets()

    expect(assets).toHaveLength(1)
    expect(assets[0].content).toBe('Title\nSummary: test content')
    expect(assets[0].content).not.toContain(COPYRIGHT_NOTICE)
  })
})
