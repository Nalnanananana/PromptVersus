import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadAishortAssets, resetAishortCacheForTests } from './aishort-prompt-assets'

const COPYRIGHT_NOTICE = '版权说明：本条目仅整合公开元数据与摘要，不含完整 prompt 正文。'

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
              categoryName: '内容生产与写作',
              secondaryName: '通用润色/改写',
              title: '测试资产',
              content: `标题\n摘要：测试内容\n${COPYRIGHT_NOTICE}`,
              tags: ['写作'],
              score: 1,
              qualityTier: '可用资产',
              link: 'https://example.com',
              language: '中文',
            },
          ]),
      }),
    )

    const assets = await loadAishortAssets()

    expect(assets).toHaveLength(1)
    expect(assets[0].content).toBe('标题\n摘要：测试内容')
    expect(assets[0].content).not.toContain(COPYRIGHT_NOTICE)
  })
})
