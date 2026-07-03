import { describe, expect, it } from 'vitest'
import {
  promptsToJsonText,
  promptsToPlainText,
  questionsToJsonText,
  questionsToPlainText,
  parsePromptRepositoryState,
  parseQuestionRepositoryState,
} from './repo-serialization'
import type { PromptRepositoryState } from '@/lib/prompt-repository'
import type { QuestionRepositoryState } from '@/lib/question-repository'

/* ---- 测试数据 ---- */

const promptState: PromptRepositoryState = {
  categories: [
    { id: 'writing', name: '写作' },
    { id: 'code-review', name: '代码审查' },
  ],
  prompts: [
    { id: 'p1', categoryId: 'writing', title: '标题A', content: '正文A' },
    { id: 'p2', categoryId: 'code-review', title: '标题B', content: '正文B' },
  ],
}

const questionState: QuestionRepositoryState = {
  categories: [{ id: 'writing', name: '写作评测' }],
  questions: [
    { id: 'q1', categoryId: 'writing', title: '题目1', content: '正文1' },
  ],
}

describe('repo-serialization', () => {
  /* ---- JSON 导出 ---- */
  it('promptsToJsonText produces valid JSON with correct shape', () => {
    const json = promptsToJsonText(promptState)
    const parsed = JSON.parse(json)
    expect(parsed.prompts).toHaveLength(2)
    expect(parsed.prompts[0].title).toBe('标题A')
    expect(parsed.categories).toHaveLength(2)
  })

  it('questionsToJsonText produces valid JSON with correct shape', () => {
    const json = questionsToJsonText(questionState)
    const parsed = JSON.parse(json)
    expect(parsed.questions).toHaveLength(1)
    expect(parsed.questions[0].title).toBe('题目1')
  })

  /* ---- TXT 导出 ---- */
  it('promptsToPlainText contains category headers and titles', () => {
    const text = promptsToPlainText(promptState)
    expect(text).toContain('Prompt 仓库导出')
    expect(text).toContain('分类：写作')
    expect(text).toContain('标题A')
    expect(text).toContain('正文A')
    expect(text).toContain('分类：代码审查')
    expect(text).toContain('标题B')
  })

  it('questionsToPlainText contains question title and content', () => {
    const text = questionsToPlainText(questionState)
    expect(text).toContain('标准题库导出')
    expect(text).toContain('题目1')
  })

  it('promptsToPlainText skips empty categories', () => {
    const stateWithEmpty: PromptRepositoryState = {
      categories: [
        { id: 'writing', name: '写作' },
        { id: 'empty', name: '空分类' },
      ],
      prompts: [{ id: 'p1', categoryId: 'writing', title: '标题A', content: '正文A' }],
    }
    const text = promptsToPlainText(stateWithEmpty)
    expect(text).not.toContain('空分类')
    expect(text).toContain('写作')
  })

  /* ---- JSON 导入校验 ---- */
  it('parsePromptRepositoryState accepts valid structure', () => {
    const raw = JSON.parse(promptsToJsonText(promptState))
    const result = parsePromptRepositoryState(raw)
    expect(result).not.toBeNull()
    expect(result!.prompts).toHaveLength(2)
  })

  it('parsePromptRepositoryState rejects invalid structure', () => {
    expect(parsePromptRepositoryState(null)).toBeNull()
    expect(parsePromptRepositoryState({})).toBeNull()
    expect(parsePromptRepositoryState({ prompts: [] })).toBeNull()
    expect(parsePromptRepositoryState({ prompts: [{ id: 1 }] })).toBeNull()
    expect(parsePromptRepositoryState('not an object')).toBeNull()
  })

  it('parseQuestionRepositoryState accepts valid structure', () => {
    const raw = JSON.parse(questionsToJsonText(questionState))
    const result = parseQuestionRepositoryState(raw)
    expect(result).not.toBeNull()
    expect(result!.questions).toHaveLength(1)
  })

  it('parseQuestionRepositoryState rejects invalid structure', () => {
    expect(parseQuestionRepositoryState(null)).toBeNull()
    expect(parseQuestionRepositoryState({})).toBeNull()
    expect(parseQuestionRepositoryState({ questions: [{ id: 'x', title: 1 }] })).toBeNull()
  })

  /* ---- 往返测试 ---- */
  it('prompt export-then-import roundtrips correctly', () => {
    const json = promptsToJsonText(promptState)
    const parsed = JSON.parse(json)
    const restored = parsePromptRepositoryState(parsed)
    expect(restored).not.toBeNull()
    expect(restored!.prompts).toHaveLength(2)
    expect(restored!.prompts[0]).toEqual(promptState.prompts[0])
  })

  it('question export-then-import roundtrips correctly', () => {
    const json = questionsToJsonText(questionState)
    const parsed = JSON.parse(json)
    const restored = parseQuestionRepositoryState(parsed)
    expect(restored).not.toBeNull()
    expect(restored!.questions).toHaveLength(1)
    expect(restored!.questions[0]).toEqual(questionState.questions[0])
  })
})
