import { describe, expect, it } from 'vitest'
import {
  buildOptimizerSystemPrompt,
  buildOptimizerUserMessage,
  extractOptimizedPrompt,
} from './optimizer-prompt'
import type { RoundQuestionResult } from './optimizer-types'

function makeQuestionResult(overrides?: Partial<RoundQuestionResult>): RoundQuestionResult {
  return {
    questionId: 'q1',
    questionTitle: '测试题目',
    averageScore: 65,
    deductionSummary: '答案缺乏具体示例',
    targetAnswer: '这是目标模型的答案。',
    judgeResult: {
      totalScore: 65,
      level: 'Fair',
      dimensions: [{ name: '准确性', score: 6, reason: '缺少示例' }],
      summary: '基本正确但不够具体',
      suggestions: ['添加示例'],
    },
    ...overrides,
  }
}

describe('buildOptimizerSystemPrompt', () => {
  it('returns a non-empty system prompt with core constraints', () => {
    const result = buildOptimizerSystemPrompt()
    expect(result).toContain('Prompt 工程师')
    expect(result).toContain('只能输出改进后的完整 Prompt 正文')
    expect(result).toContain('不能输出任何解释')
  })
})

describe('buildOptimizerUserMessage', () => {
  it('includes current prompt, score, and question results', () => {
    const result = buildOptimizerUserMessage({
      currentPrompt: '你是一个助手。',
      questionResults: [makeQuestionResult()],
      averageScore: 65,
      round: 2,
    })

    expect(result).toContain('第 2 轮优化')
    expect(result).toContain('当前平均分：65/100')
    expect(result).toContain('你是一个助手。')
    expect(result).toContain('测试题目')
    expect(result).toContain('得分：65')
    expect(result).toContain('答案缺乏具体示例')
  })

  it('handles multiple questions', () => {
    const result = buildOptimizerUserMessage({
      currentPrompt: 'test',
      questionResults: [
        makeQuestionResult({ questionTitle: '题目A', averageScore: 70 }),
        makeQuestionResult({ questionTitle: '题目B', averageScore: 55 }),
      ],
      averageScore: 62,
      round: 1,
    })

    expect(result).toContain('题目A（得分：70）')
    expect(result).toContain('题目B（得分：55）')
  })
})

describe('extractOptimizedPrompt', () => {
  it('extracts content from fenced code block', () => {
    const raw = '以下是改进后的 Prompt：\n```\n你是一个专业助手。\n```\n'
    expect(extractOptimizedPrompt(raw)).toBe('你是一个专业助手。')
  })

  it('extracts content from fenced code block with language tag', () => {
    const raw = '```markdown\n你是一个专业助手。\n```'
    expect(extractOptimizedPrompt(raw)).toBe('你是一个专业助手。')
  })

  it('returns trimmed text when no code block present', () => {
    const raw = '  你是一个改进后的助手。  '
    expect(extractOptimizedPrompt(raw)).toBe('你是一个改进后的助手。')
  })

  it('returns null for empty input', () => {
    expect(extractOptimizedPrompt('')).toBeNull()
    expect(extractOptimizedPrompt('   ')).toBeNull()
  })

  it('returns null for code block with empty content', () => {
    expect(extractOptimizedPrompt('```\n   \n```')).toBeNull()
  })
})
