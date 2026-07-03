import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { standardQuestions } from './evaluation/standard-questions'
import { ALL_QUESTION_CATEGORY_ID, QUESTION_IMPORT_STORAGE_KEY, QUESTION_REPOSITORY_STORAGE_KEY, createInitialQuestionRepositoryState, deleteCategoryFromQuestionRepository, deleteQuestionFromRepository, findQuestionImport, savePendingQuestionImport, saveQuestionRepository, type QuestionRepositoryState } from './question-repository'

const repository: QuestionRepositoryState = {
  categories: [
    { id: 'writing', name: '写作评测' },
    { id: 'code', name: '代码评测' },
  ],
  questions: [
    { id: 'rewrite', categoryId: 'writing', title: '改写题', content: '改写内容' },
    { id: 'code-null', categoryId: 'code', title: '空值题', content: '空值内容' },
    { id: 'code-test', categoryId: 'code', title: '测试题', content: '测试内容' },
  ],
}

describe('question repository helpers', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('creates the initial question repository from standard questions', () => {
    const state = createInitialQuestionRepositoryState()

    expect(state.questions).toHaveLength(standardQuestions.length)
    expect(state.questions[0]).toMatchObject({
      id: standardQuestions[0].id,
      title: standardQuestions[0].title,
      content: standardQuestions[0].content,
    })
  })

  it('removes a question by id without touching other questions or categories', () => {
    const next = deleteQuestionFromRepository(repository, 'code-null')

    expect(next.categories).toEqual(repository.categories)
    expect(next.questions).toEqual([
      { id: 'rewrite', categoryId: 'writing', title: '改写题', content: '改写内容' },
      { id: 'code-test', categoryId: 'code', title: '测试题', content: '测试内容' },
    ])
  })

  it('removes a category and every question assigned to that category', () => {
    const next = deleteCategoryFromQuestionRepository(repository, 'code')

    expect(next.categories).toEqual([{ id: 'writing', name: '写作评测' }])
    expect(next.questions).toEqual([{ id: 'rewrite', categoryId: 'writing', title: '改写题', content: '改写内容' }])
  })

  it('does not delete anything when the all category sentinel is passed', () => {
    const next = deleteCategoryFromQuestionRepository(repository, ALL_QUESTION_CATEGORY_ID)

    expect(next).toBe(repository)
  })

  it('finds imports from the repository instead of stale pending import data', () => {
    saveQuestionRepository(repository)
    savePendingQuestionImport({ id: 'rewrite', title: '旧导入题', content: '旧导入正文' })

    expect(findQuestionImport('rewrite')).toEqual({ id: 'rewrite', title: '改写题', content: '改写内容' })
  })

  it('does not revive a deleted question from stale pending import data', () => {
    saveQuestionRepository(deleteQuestionFromRepository(repository, 'rewrite'))
    window.localStorage.setItem(QUESTION_IMPORT_STORAGE_KEY, JSON.stringify({ id: 'rewrite', title: '旧导入题', content: '旧导入正文' }))

    expect(findQuestionImport('rewrite')).toBeNull()
  })

  it('persists repository writes defensively', () => {
    saveQuestionRepository(repository)

    expect(JSON.parse(window.localStorage.getItem(QUESTION_REPOSITORY_STORAGE_KEY) ?? '{}')).toEqual(repository)
  })

  it('does not throw when repository storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage unavailable')
    })

    expect(() => saveQuestionRepository(repository)).not.toThrow()
  })
})
