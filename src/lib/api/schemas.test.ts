import { describe, expect, it } from 'vitest'
import { evaluateAnswerRequestSchema, providerConfigSchema } from './schemas'

const validProvider = {
  id: 'target-model',
  kind: 'openai',
  name: 'OpenAI · gpt-4o-mini',
  baseUrl: 'https://api.openai.com/v1',
  apiKey: 'sk-demo',
  model: 'gpt-4o-mini',
  maxConcurrency: 1,
  timeoutMs: 60000,
  retryCount: 0,
}

describe('providerConfigSchema', () => {
  it('accepts a valid real provider config', () => {
    expect(providerConfigSchema.parse(validProvider).model).toBe('gpt-4o-mini')
  })

  it('rejects invalid provider kind', () => {
    expect(() => providerConfigSchema.parse({ ...validProvider, kind: 'bad' })).toThrow()
  })

  it('keeps operational limits for API route clamping', () => {
    expect(providerConfigSchema.parse({ ...validProvider, maxConcurrency: 99 }).maxConcurrency).toBe(99)
  })
})

describe('evaluateAnswerRequestSchema', () => {
  it('accepts a valid double-model evaluation request', () => {
    const request = evaluateAnswerRequestSchema.parse({
      prompt: { id: 'prompt-1', title: '测试 Prompt', content: '请回答问题：{{question}}' },
      question: { id: 'question-1', title: '测试题', content: '什么是 PromptOps？' },
      targetProvider: validProvider,
      judgeProvider: { ...validProvider, id: 'judge-model', name: 'OpenAI · judge' },
      evaluationPrompt: '请输出 JSON 评分。',
    })

    expect(request.question.title).toBe('测试题')
  })
})
