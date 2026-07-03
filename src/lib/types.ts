export type PromptVersion = {
  id: string
  promptId: string
  name: string
  version: string
  content: string
  variables: string[]
  changeNote: string
  createdAt: string
}

export type ProviderKind = 'mock' | 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'openai-compatible'

export type ApiProviderConfig = {
  id: string
  kind: ProviderKind
  name: string
  baseUrl?: string
  apiKey?: string
  model: string
  maxConcurrency: number
  rpmLimit?: number
  tpmLimit?: number
  timeoutMs: number
  retryCount: number
  scenario?: MockScenario
}

export type MockScenario = 'normal' | 'json-error' | 'hallucination' | 'rate-limit' | 'timeout' | 'low-quality'

export type LlmRequest = {
  /** 系统级指令；为空时 provider 不发送 system 消息。 */
  prompt: string
  /** 发送给模型的用户消息正文。 */
  userMessage: string
  /**
   * 可选模板变量。仅 MockProvider 用于占位符替换；真实 provider 不消费此字段。
   */
  variables?: Record<string, string>
  /** 可选 mock 场景标识，供 MockProvider 选择返回内容（真实 provider 忽略）。 */
  mockKey?: string
}

export type LlmResponse = {
  content: string
  /** 模型的思考/推理过程（如有）：<think> 标签、reasoning_content、Anthropic thinking。 */
  reasoning?: string
  inputTokens: number
  outputTokens: number
  latencyMs: number
  providerId: string
  model: string
}
