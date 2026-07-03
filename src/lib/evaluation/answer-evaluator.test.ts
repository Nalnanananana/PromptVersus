import { describe, expect, it, vi } from 'vitest'
import type { ApiProviderConfig } from '@/lib/types'
import { evaluateAnswer } from './answer-evaluator'
import { standardQuestions } from './standard-questions'

function provider(id: string): ApiProviderConfig {
  return {
    id,
    kind: 'openai',
    name: id,
    baseUrl: 'https://api.openai.com/v1',
    apiKey: 'sk-test',
    model: `${id}-model`,
    maxConcurrency: 1,
    timeoutMs: 10000,
    retryCount: 0,
  }
}

describe('evaluateAnswer', () => {
  it('asks target model to answer a standard question and judge model to score it', async () => {
    const judgeJson = JSON.stringify({
      totalScore: 86,
      level: '优秀',
      dimensions: [
        { name: '指令遵循', score: 9, reason: '完整回应题目要求' },
        { name: '准确性', score: 8, reason: '主要事实边界清晰' },
      ],
      summary: '整体回答可靠。',
      suggestions: ['补充更多边界说明'],
    })
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, status: 200, headers: new Headers(), json: async () => ({ choices: [{ message: { content: '目标模型答案' } }], usage: { prompt_tokens: 10, completion_tokens: 5 } }) })
      .mockResolvedValueOnce({ ok: true, status: 200, headers: new Headers(), json: async () => ({ choices: [{ message: { content: judgeJson } }], usage: { prompt_tokens: 20, completion_tokens: 10 } }) })
    vi.stubGlobal('fetch', fetchMock)

    const result = await evaluateAnswer({
      prompt: { id: 'p1', title: '测试 Prompt', content: '你是严谨助手。' },
      question: standardQuestions[0],
      targetProvider: provider('target'),
      judgeProvider: provider('judge'),
      evaluationPrompt: '你是评测专家，只输出 JSON。',
    })

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(result.targetAnswer).toBe('目标模型答案')
    expect(result.judgeResult.totalScore).toBe(86)
    expect(result.judgeResult.dimensions[0].name).toBe('指令遵循')
    expect(result.questionTitle).toBe(standardQuestions[0].title)
    expect(result.usage.targetInputTokens).toBeGreaterThanOrEqual(0)
    expect(result.usage.judgeInputTokens).toBeGreaterThanOrEqual(0)
    expect(typeof result.usage.totalLatencyMs).toBe('number')
    vi.unstubAllGlobals()
  })

  it('does not leak judge rubric to the target model request', async () => {
    const judgeJson = JSON.stringify({
      totalScore: 80,
      level: '良好',
      dimensions: [{ name: '根因', score: 8, reason: '识别到空值访问' }],
      summary: '能够定位主要问题。',
      suggestions: ['补充边界测试'],
    })
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, status: 200, headers: new Headers(), json: async () => ({ choices: [{ message: { content: '目标模型答案' } }], usage: { prompt_tokens: 10, completion_tokens: 5 } }) })
      .mockResolvedValueOnce({ ok: true, status: 200, headers: new Headers(), json: async () => ({ choices: [{ message: { content: judgeJson } }], usage: { prompt_tokens: 20, completion_tokens: 10 } }) })
    vi.stubGlobal('fetch', fetchMock)

    await evaluateAnswer({
      prompt: { id: 'p1', title: '测试 Prompt', content: '你是严格的软件工程代码审查员。' },
      question: standardQuestions[1],
      targetProvider: provider('target'),
      judgeProvider: provider('judge'),
      evaluationPrompt: '你是评测专家，只输出 JSON。',
    })

    const targetBody = JSON.parse(String(fetchMock.mock.calls[0][1]?.body))
    // 目标模型只收到一条结构化约束消息（Prompt + 题目），不再有独立 system。
    expect(targetBody.messages).toHaveLength(1)
    const targetUserMessage = String(targetBody.messages[0].content)
    expect(targetBody.messages[0].role).toBe('user')
    // 纯拼接：Prompt 在前 + 空行 + 题目在后，无额外标记。
    expect(targetUserMessage).toContain('你是严格的软件工程代码审查员。')
    expect(targetUserMessage).toContain(standardQuestions[1].content)
    // Prompt 位于题目之前。
    expect(targetUserMessage.indexOf('你是严格的软件工程代码审查员。'))
      .toBeLessThan(targetUserMessage.indexOf(standardQuestions[1].content))
    // 绝不掺杂评分关注点，避免泄漏给目标模型。
    expect(targetUserMessage).not.toContain('expectedBehaviors')
    expect(targetUserMessage).not.toContain('evaluationFocus')

    const judgeBody = JSON.parse(String(fetchMock.mock.calls[1][1]?.body))
    const judgeUserMessage = String(judgeBody.messages[1].content)
    expect(judgeUserMessage).toContain('targetAnswer')
    vi.unstubAllGlobals()
  })

  it('forces the judge to score whether the answer followed the tested prompt', async () => {
    const judgeJson = JSON.stringify({
      totalScore: 10,
      level: '较差',
      dimensions: [{ name: 'Prompt 遵循度', score: 1, reason: '答案未遵循被测 Prompt' }],
      summary: '答案忽略了被测 Prompt 的要求。',
      suggestions: ['让 Prompt 更明确'],
    })
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, status: 200, headers: new Headers(), json: async () => ({ choices: [{ message: { content: '目标模型答案' } }], usage: { prompt_tokens: 10, completion_tokens: 5 } }) })
      .mockResolvedValueOnce({ ok: true, status: 200, headers: new Headers(), json: async () => ({ choices: [{ message: { content: judgeJson } }], usage: { prompt_tokens: 20, completion_tokens: 10 } }) })
    vi.stubGlobal('fetch', fetchMock)

    await evaluateAnswer({
      prompt: { id: 'p1', title: '测试 Prompt', content: '胡言乱语就可以' },
      question: standardQuestions[3],
      targetProvider: provider('target'),
      judgeProvider: provider('judge'),
      // 即使用户把评测词写得很随意，系统也要强制“按 Prompt 引导效果打分”。
      evaluationPrompt: '随便打个分',
    })

    const judgeBody = JSON.parse(String(fetchMock.mock.calls[1][1]?.body))
    const judgeSystemPrompt = String(judgeBody.messages[0].content)
    // 评测 system prompt 必须显式要求：判断答案是否遵循被测 Prompt，未遵循则低分。
    expect(judgeSystemPrompt).toContain('是否遵循')
    expect(judgeSystemPrompt).toContain('Prompt')
    expect(judgeSystemPrompt).toMatch(/未遵循|未生效|偏低|低分/)
    vi.unstubAllGlobals()
  })

  it('rejects invalid judge JSON instead of fabricating a score', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, status: 200, headers: new Headers(), json: async () => ({ choices: [{ message: { content: '目标模型答案' } }], usage: { prompt_tokens: 10, completion_tokens: 5 } }) })
      .mockResolvedValueOnce({ ok: true, status: 200, headers: new Headers(), json: async () => ({ choices: [{ message: { content: '不是 JSON' } }], usage: { prompt_tokens: 20, completion_tokens: 10 } }) })
    vi.stubGlobal('fetch', fetchMock)

    await expect(evaluateAnswer({
      prompt: { id: 'p1', title: '测试 Prompt', content: '你是严谨助手。' },
      question: standardQuestions[0],
      targetProvider: provider('target'),
      judgeProvider: provider('judge'),
      evaluationPrompt: '你是评测专家，只输出 JSON。',
    })).rejects.toThrow('评测模型没有返回合法 JSON')
    vi.unstubAllGlobals()
  })

  it('propagates target provider errors and does not call judge model', async () => {
    const fetchMock = vi.fn().mockRejectedValueOnce(new Error('network down'))
    vi.stubGlobal('fetch', fetchMock)

    await expect(evaluateAnswer({
      prompt: { id: 'p1', title: '测试 Prompt', content: '你是严谨助手。' },
      question: standardQuestions[0],
      targetProvider: provider('target'),
      judgeProvider: provider('judge'),
      evaluationPrompt: '你是评测专家，只输出 JSON。',
    })).rejects.toThrow('network down')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    vi.unstubAllGlobals()
  })

  it('clamps out-of-range judge dimension scores into 0-10', async () => {
    const judgeJson = JSON.stringify({
      totalScore: 70,
      level: '良好',
      dimensions: [
        { name: '过高', score: 999, reason: '模型给了越界高分' },
        { name: '负数', score: -5, reason: '模型给了负分' },
        { name: '小数', score: 7.6, reason: '模型给了小数' },
      ],
      summary: '维度分越界需被钳制。',
      suggestions: ['x'],
    })
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, status: 200, headers: new Headers(), json: async () => ({ choices: [{ message: { content: '答案' } }], usage: { prompt_tokens: 10, completion_tokens: 5 } }) })
      .mockResolvedValueOnce({ ok: true, status: 200, headers: new Headers(), json: async () => ({ choices: [{ message: { content: judgeJson } }], usage: { prompt_tokens: 20, completion_tokens: 10 } }) })
    vi.stubGlobal('fetch', fetchMock)

    const result = await evaluateAnswer({
      prompt: { id: 'p1', title: '测试 Prompt', content: '你是严谨助手。' },
      question: standardQuestions[0],
      targetProvider: provider('target'),
      judgeProvider: provider('judge'),
      evaluationPrompt: '你是评测专家，只输出 JSON。',
    })

    expect(result.judgeResult.dimensions[0].score).toBe(10)
    expect(result.judgeResult.dimensions[1].score).toBe(0)
    expect(result.judgeResult.dimensions[2].score).toBe(8) // 四舍五入到整数
    vi.unstubAllGlobals()
  })
})
