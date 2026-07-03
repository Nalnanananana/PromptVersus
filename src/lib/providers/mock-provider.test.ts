import { describe, expect, it } from 'vitest'
import type { ApiProviderConfig } from '@/lib/types'
import { RateLimitError } from './provider-types'
import { MockProvider } from './mock-provider'

function mockConfig(scenario: ApiProviderConfig['scenario']): ApiProviderConfig {
  return {
    id: `mock-${scenario}`,
    kind: 'mock',
    name: `Mock ${scenario}`,
    model: 'mock-fast',
    maxConcurrency: 4,
    timeoutMs: 10000,
    retryCount: 1,
    scenario,
  }
}

describe('MockProvider', () => {
  it('returns scenario-based content for the normal case', async () => {
    const provider = new MockProvider(mockConfig('normal'))
    const response = await provider.invoke({ prompt: '你是助手', userMessage: '请处理这段内容' })

    expect(response.content).toContain('Mock LLM 输出')
    expect(response.inputTokens).toBeGreaterThan(0)
    expect(response.providerId).toBe('mock-normal')
  })

  it('simulates rate limit once per mockKey', async () => {
    const provider = new MockProvider(mockConfig('rate-limit'))
    const req = { prompt: '你是助手', userMessage: '内容', mockKey: 'case-1' }

    await expect(provider.invoke(req)).rejects.toBeInstanceOf(RateLimitError)
    await expect(provider.invoke(req)).resolves.toBeTruthy()
  })
})
