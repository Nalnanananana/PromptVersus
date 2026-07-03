import type { ApiProviderConfig, LlmRequest, LlmResponse } from '@/lib/types'
import { MockProvider } from './mock-provider'
import type { LlmProvider } from './provider-types'
import {
  appendPath,
  buildChatCompletionsUrl,
  buildResponse,
  fallbackInputTokens,
  fallbackOutputTokens,
  parseProviderResponse,
  splitInlineReasoning,
  buildChatMessages,
  requireProviderConfig,
  toProviderError,
} from './provider-utils'

abstract class BaseHttpProvider implements LlmProvider {
  id: string

  constructor(protected readonly config: ApiProviderConfig) {
    this.id = config.id
  }

  abstract invoke(request: LlmRequest): Promise<LlmResponse>

  protected createAbortController() {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs)
    return { controller, timer }
  }
}

class ChatCompletionsProvider extends BaseHttpProvider {
  constructor(config: ApiProviderConfig, private readonly providerName: string) {
    super(config)
  }

  async invoke(request: LlmRequest): Promise<LlmResponse> {
    requireProviderConfig(this.config)
    const { controller, timer } = this.createAbortController()
    const started = Date.now()
    const userMessage = request.userMessage

    try {
      const response = await fetch(buildChatCompletionsUrl(this.config.baseUrl!), {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          model: this.config.model,
          temperature: 0.2,
          messages: buildChatMessages(request.prompt, userMessage),
        }),
      })
      const data = await parseProviderResponse(response, this.providerName)
      const message = data.choices?.[0]?.message
      const rawContent = String(message?.content ?? '')
      // reasoning 优先取显式字段（DeepSeek/兼容网关的 reasoning_content），
      // 否则尝试从正文剥离内联 <think> 块。
      const explicitReasoning = typeof message?.reasoning_content === 'string' ? message.reasoning_content : ''
      const { content, reasoning: inlineReasoning } = splitInlineReasoning(rawContent)
      const reasoning = explicitReasoning.trim() || inlineReasoning
      const inputTokens = Number(data.usage?.prompt_tokens ?? fallbackInputTokens(request.prompt, userMessage))
      const outputTokens = Number(data.usage?.completion_tokens ?? fallbackOutputTokens(content))
      return buildResponse(this.config, started, content, inputTokens, outputTokens, reasoning)
    } catch (error) {
      toProviderError(error)
    } finally {
      clearTimeout(timer)
    }
  }
}

class OpenAIProvider extends ChatCompletionsProvider {
  constructor(config: ApiProviderConfig) {
    super(config, 'OpenAI')
  }
}

class DeepSeekProvider extends ChatCompletionsProvider {
  constructor(config: ApiProviderConfig) {
    super(config, 'DeepSeek')
  }
}

class OpenAICompatibleProvider extends ChatCompletionsProvider {
  constructor(config: ApiProviderConfig) {
    super(config, 'OpenAI-compatible')
  }
}

class AnthropicProvider extends BaseHttpProvider {
  async invoke(request: LlmRequest): Promise<LlmResponse> {
    requireProviderConfig(this.config)
    const { controller, timer } = this.createAbortController()
    const started = Date.now()
    const userMessage = request.userMessage

    try {
      const response = await fetch(appendPath(this.config.baseUrl!, '/messages'), {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.config.apiKey!,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: this.config.model,
          max_tokens: 2048,
          temperature: 0.2,
          // prompt 为空时省略 system 字段（指令已并入用户消息）。
          ...(request.prompt.trim() ? { system: request.prompt } : {}),
          messages: [{ role: 'user', content: userMessage }],
        }),
      })
      const data = await parseProviderResponse(response, 'Anthropic')
      const parts: Array<{ type?: string; text?: string; thinking?: string }> = Array.isArray(data.content) ? data.content : []
      // 正文只取 text 块；thinking 块（扩展思考）单独汇总为 reasoning。
      const content = parts.filter((p) => p.type !== 'thinking').map((p) => p.text ?? '').join('')
      const reasoning = parts.filter((p) => p.type === 'thinking').map((p) => p.thinking ?? '').join('\n').trim()
      const inputTokens = Number(data.usage?.input_tokens ?? fallbackInputTokens(request.prompt, userMessage))
      const outputTokens = Number(data.usage?.output_tokens ?? fallbackOutputTokens(content))
      return buildResponse(this.config, started, content, inputTokens, outputTokens, reasoning)
    } catch (error) {
      toProviderError(error)
    } finally {
      clearTimeout(timer)
    }
  }
}

class GeminiProvider extends BaseHttpProvider {
  async invoke(request: LlmRequest): Promise<LlmResponse> {
    requireProviderConfig(this.config)
    const { controller, timer } = this.createAbortController()
    const started = Date.now()
    const userMessage = request.userMessage
    const model = encodeURIComponent(this.config.model)
    const key = encodeURIComponent(this.config.apiKey!)

    try {
      const response = await fetch(appendPath(this.config.baseUrl!, `/models/${model}:generateContent?key=${key}`), {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          // prompt 为空时省略 systemInstruction（指令已并入用户消息）。
          ...(request.prompt.trim() ? { systemInstruction: { parts: [{ text: request.prompt }] } } : {}),
          contents: [{ role: 'user', parts: [{ text: userMessage }] }],
          generationConfig: { temperature: 0.2 },
        }),
      })
      const data = await parseProviderResponse(response, 'Gemini')
      const parts = data.candidates?.[0]?.content?.parts
      const rawContent = Array.isArray(parts) ? parts.map((part: { text?: string }) => part.text ?? '').join('') : ''
      const { content, reasoning } = splitInlineReasoning(rawContent)
      const inputTokens = Number(data.usageMetadata?.promptTokenCount ?? fallbackInputTokens(request.prompt, userMessage))
      const outputTokens = Number(data.usageMetadata?.candidatesTokenCount ?? fallbackOutputTokens(content))
      return buildResponse(this.config, started, content, inputTokens, outputTokens, reasoning)
    } catch (error) {
      toProviderError(error)
    } finally {
      clearTimeout(timer)
    }
  }
}

export function createProvider(config: ApiProviderConfig): LlmProvider {
  switch (config.kind) {
    case 'mock':
      return new MockProvider(config)
    case 'openai':
      return new OpenAIProvider(config)
    case 'deepseek':
      return new DeepSeekProvider(config)
    case 'anthropic':
      return new AnthropicProvider(config)
    case 'gemini':
      return new GeminiProvider(config)
    case 'openai-compatible':
      return new OpenAICompatibleProvider(config)
  }
}
