import type { ApiProviderConfig, LlmRequest, LlmResponse } from '@/lib/types'
import { estimateTokens } from '@/lib/cost/tokenizer'
import { RateLimitError, TimeoutProviderError, type LlmProvider } from './provider-types'

/** Mock 基础延迟（ms）—— 内聚在此，不依赖外部价格/延迟表。 */
const MOCK_LATENCY_BASE_MS = 120

function fillTemplate(prompt: string, variables: Record<string, string>): string {
  return Object.entries(variables).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), prompt)
}

/** 按 scenario 生成 mock 内容；正常场景返回一段通用的结构化文本。 */
function responseForScenario(scenario: ApiProviderConfig['scenario']): string {
  switch (scenario) {
    case 'json-error':
      return '```json\n{"title":"报告"}\n```'
    case 'hallucination':
      return '根据材料，该产品市场第一，官方数据为 100%，无需进一步验证。'
    case 'low-quality':
      return '可以。'
    default:
      return 'Mock LLM 输出：已根据用户消息生成结果。'
  }
}

/**
 * MockProvider —— 本地无网络的模拟 provider，用于演示与测试。
 *
 * 不依赖被测 Prompt 的语义，仅按 scenario 返回预设内容；
 * mockKey 用于 rate-limit 场景的去重（保证同一 key 只限流一次）。
 */
export class MockProvider implements LlmProvider {
  id: string
  private rateLimited = new Set<string>()

  constructor(private readonly config: ApiProviderConfig) {
    this.id = config.id
  }

  async invoke(request: LlmRequest): Promise<LlmResponse> {
    const scenario = this.config.scenario ?? 'normal'
    const key = request.mockKey ?? request.userMessage
    if (scenario === 'rate-limit' && !this.rateLimited.has(key)) {
      this.rateLimited.add(key)
      throw new RateLimitError('Mock 429 rate limit', 30)
    }
    if (scenario === 'timeout') {
      throw new TimeoutProviderError('Mock timeout')
    }

    const mergedPrompt = fillTemplate(request.prompt, request.variables ?? {})
    const content = responseForScenario(scenario)
    const inputTokens = estimateTokens(`${mergedPrompt}\n${request.userMessage}`)
    const outputTokens = estimateTokens(content)
    const latencyMs = MOCK_LATENCY_BASE_MS + outputTokens * 3

    return {
      content,
      inputTokens,
      outputTokens,
      latencyMs,
      providerId: this.config.id,
      model: this.config.model,
    }
  }
}
