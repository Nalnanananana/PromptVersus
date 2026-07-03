import type { ApiProviderConfig, LlmResponse } from '@/lib/types'
import { estimateTokens } from '@/lib/cost/tokenizer'
import { RateLimitError, TimeoutProviderError } from './provider-types'
import { assertPublicUrl } from './ssrf-guard'

export function requireProviderConfig(config: ApiProviderConfig) {
  if (!config.baseUrl?.trim()) throw new Error(`${config.name} 缺少 Base URL`)
  if (!config.apiKey?.trim()) throw new Error(`${config.name} 缺少 API Key`)
  if (!config.model?.trim()) throw new Error(`${config.name} 缺少模型 ID`)
}

export function trimTrailingSlash(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/$/, '')
  if (!/^https?:\/\//i.test(trimmed)) throw new Error('Base URL 必须以 http:// 或 https:// 开头')
  // SSRF 防护：所有真实 provider 的 URL 构造都经过这里，是天然收口点。
  assertPublicUrl(trimmed)
  return trimmed
}

export function appendPath(baseUrl: string, path: string): string {
  const base = trimTrailingSlash(baseUrl)
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${base}${normalizedPath}`
}

export function buildChatCompletionsUrl(baseUrl: string): string {
  const base = trimTrailingSlash(baseUrl)
  return base.endsWith('/chat/completions') ? base : `${base}/chat/completions`
}

/**
 * 组装 OpenAI 风格的 messages 数组。
 *
 * prompt 为空时省略 system 消息：目标模型评测已把指令并入用户消息，
 * 不应再发一条空 system（部分网关会因空 system 报错或产生噪声）。
 * judge 等场景 prompt 非空时，system 照常置于首位。
 */
export function buildChatMessages(systemPrompt: string, userMessage: string) {
  const messages: Array<{ role: 'system' | 'user'; content: string }> = []
  if (systemPrompt.trim()) messages.push({ role: 'system', content: systemPrompt })
  messages.push({ role: 'user', content: userMessage })
  return messages
}

export function buildResponse(
  config: ApiProviderConfig,
  started: number,
  content: string,
  inputTokens: number,
  outputTokens: number,
  reasoning?: string,
): LlmResponse {
  return {
    content,
    reasoning: reasoning?.trim() || undefined,
    inputTokens,
    outputTokens,
    latencyMs: Date.now() - started,
    providerId: config.id,
    model: config.model,
  }
}

/**
 * 从模型正文中剥离 <think>...</think> 思考块。
 *
 * 部分模型（如 DeepSeek-R1 系列经 OpenAI-compatible 网关）会把思考过程内联在
 * content 里。返回剥离后的正文与提取到的思考文本，供上层分别展示。
 * 未包含 think 块时 reasoning 为空、正文原样返回。
 */
export function splitInlineReasoning(content: string): { content: string; reasoning: string } {
  const match = content.match(/<think>([\s\S]*?)<\/think>/i)
  if (!match) return { content, reasoning: '' }
  const reasoning = match[1]?.trim() ?? ''
  const stripped = content.replace(/<think>[\s\S]*?<\/think>/i, '').trim()
  return { content: stripped, reasoning }
}

export function fallbackInputTokens(prompt: string, userMessage: string): number {
  return estimateTokens(prompt + userMessage)
}

export function fallbackOutputTokens(content: string): number {
  return estimateTokens(content)
}

export async function parseProviderResponse(response: Response, providerName: string) {
  if (response.status === 429) {
    const retryAfter = Number(response.headers.get('retry-after') ?? 1)
    throw new RateLimitError(`${providerName} 返回 429 限流`, retryAfter * 1000)
  }
  if (!response.ok) {
    const text = await response.text()
    throw new Error(`${providerName} 调用失败：HTTP ${response.status} ${text.slice(0, 160)}`)
  }
  return response.json()
}

export function toProviderError(error: unknown): never {
  if (error instanceof RateLimitError) throw error
  if (error instanceof DOMException && error.name === 'AbortError') throw new TimeoutProviderError('API 调用超时')
  throw error
}
