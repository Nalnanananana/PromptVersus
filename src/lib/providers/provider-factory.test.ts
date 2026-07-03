import { describe, expect, it, vi } from 'vitest'
import type { ApiProviderConfig, LlmRequest } from '@/lib/types'
import { createProvider } from './provider-factory'

const request: LlmRequest = {
  prompt: '系统 Prompt',
  userMessage: '用户消息内容',
}

function config(kind: ApiProviderConfig['kind'], baseUrl: string): ApiProviderConfig {
  return {
    id: `${kind}-test`,
    kind,
    name: `${kind} Test`,
    baseUrl,
    apiKey: 'sk-test',
    model: `${kind}-model`,
    maxConcurrency: 1,
    timeoutMs: 10000,
    retryCount: 1,
  }
}

describe('provider adapters', () => {
  it('calls OpenAI chat completions with OpenAI request schema', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({ choices: [{ message: { content: 'openai output' } }], usage: { prompt_tokens: 10, completion_tokens: 5 } }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const response = await createProvider(config('openai', 'https://api.openai.com/v1')).invoke(request)
    const [url, init] = fetchMock.mock.calls[0]
    const body = JSON.parse(String(init.body))

    expect(url).toBe('https://api.openai.com/v1/chat/completions')
    expect(init.headers.Authorization).toBe('Bearer sk-test')
    expect(body.model).toBe('openai-model')
    expect(body.messages[0]).toEqual({ role: 'system', content: '系统 Prompt' })
    expect(response.content).toBe('openai output')
    expect(response.inputTokens).toBe(10)
    expect(response.outputTokens).toBe(5)
    vi.unstubAllGlobals()
  })

  it('omits the system message when prompt is empty (merged into user message)', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({ choices: [{ message: { content: 'ok' } }], usage: { prompt_tokens: 1, completion_tokens: 1 } }),
    })
    vi.stubGlobal('fetch', fetchMock)

    await createProvider(config('openai', 'https://api.openai.com/v1')).invoke({
      ...request,
      prompt: '',
      userMessage: '被测 Prompt\n\n题目素材',
    })
    const body = JSON.parse(String(fetchMock.mock.calls[0][1].body))

    // 空 prompt 不应产生 system 消息，只保留合并后的用户消息。
    expect(body.messages).toHaveLength(1)
    expect(body.messages[0]).toEqual({ role: 'user', content: '被测 Prompt\n\n题目素材' })
    vi.unstubAllGlobals()
  })

  it('calls DeepSeek through its own chat completions adapter', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({ choices: [{ message: { content: 'deepseek output' } }], usage: { prompt_tokens: 7, completion_tokens: 3 } }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const response = await createProvider(config('deepseek', 'https://api.deepseek.com/v1')).invoke(request)
    const [url, init] = fetchMock.mock.calls[0]
    const body = JSON.parse(String(init.body))

    expect(url).toBe('https://api.deepseek.com/v1/chat/completions')
    expect(body.model).toBe('deepseek-model')
    expect(response.content).toBe('deepseek output')
    vi.unstubAllGlobals()
  })

  it('calls Anthropic messages API and parses Claude response schema', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({ content: [{ type: 'text', text: 'claude output' }], usage: { input_tokens: 12, output_tokens: 6 } }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const response = await createProvider(config('anthropic', 'https://api.anthropic.com/v1')).invoke(request)
    const [url, init] = fetchMock.mock.calls[0]
    const body = JSON.parse(String(init.body))

    expect(url).toBe('https://api.anthropic.com/v1/messages')
    expect(init.headers['x-api-key']).toBe('sk-test')
    expect(init.headers['anthropic-version']).toBe('2023-06-01')
    expect(body.system).toBe('系统 Prompt')
    expect(body.messages[0].role).toBe('user')
    expect(response.content).toBe('claude output')
    expect(response.inputTokens).toBe(12)
    expect(response.outputTokens).toBe(6)
    vi.unstubAllGlobals()
  })

  it('calls Gemini generateContent API and parses Gemini response schema', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({
        candidates: [{ content: { parts: [{ text: 'gemini ' }, { text: 'output' }] } }],
        usageMetadata: { promptTokenCount: 11, candidatesTokenCount: 4 },
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const response = await createProvider(config('gemini', 'https://generativelanguage.googleapis.com/v1beta')).invoke(request)
    const [url, init] = fetchMock.mock.calls[0]
    const body = JSON.parse(String(init.body))

    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-model:generateContent?key=sk-test')
    expect(body.systemInstruction.parts[0].text).toBe('系统 Prompt')
    expect(body.contents[0].parts[0].text).toBe('用户消息内容')
    expect(response.content).toBe('gemini output')
    expect(response.inputTokens).toBe(11)
    expect(response.outputTokens).toBe(4)
    vi.unstubAllGlobals()
  })

  it('rejects real providers with missing required model, base URL, or API key', async () => {
    await expect(createProvider({ ...config('openai', ''), baseUrl: '' }).invoke(request)).rejects.toThrow('缺少 Base URL')
    await expect(createProvider({ ...config('openai', 'https://api.openai.com/v1'), apiKey: '' }).invoke(request)).rejects.toThrow('缺少 API Key')
    await expect(createProvider({ ...config('openai', 'https://api.openai.com/v1'), model: '' }).invoke(request)).rejects.toThrow('缺少模型 ID')
  })

  it('keeps OpenAI-compatible as a separate custom adapter', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({ choices: [{ message: { content: 'compatible output' } }], usage: { prompt_tokens: 3, completion_tokens: 2 } }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const response = await createProvider(config('openai-compatible', 'https://gateway.example.com/v1')).invoke(request)

    expect(fetchMock.mock.calls[0][0]).toBe('https://gateway.example.com/v1/chat/completions')
    expect(response.content).toBe('compatible output')
    vi.unstubAllGlobals()
  })
})
