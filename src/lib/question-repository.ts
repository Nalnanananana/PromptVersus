import { standardQuestions } from '@/lib/evaluation/standard-questions'
import type { StandardQuestion } from '@/lib/evaluation/answer-evaluation-contract'
import { readJsonFromStorage, writeJsonToStorage } from '@/lib/storage/safe-local-storage'

export const QUESTION_REPOSITORY_STORAGE_KEY = 'promptops.questionRepository'
export const QUESTION_IMPORT_STORAGE_KEY = 'promptops.pendingQuestionImport'
export const ALL_QUESTION_CATEGORY_ID = 'all'

export type QuestionCategory = {
  id: string
  name: string
}

export type QuestionRepositoryQuestion = StandardQuestion & {
  categoryId: string
}

export type QuestionRepositoryState = {
  categories: QuestionCategory[]
  questions: QuestionRepositoryQuestion[]
  /** 回收站：被删除的题目，可恢复或清空 */
  trashedQuestions?: QuestionRepositoryQuestion[]
  /** 置顶题目 id，顺序越靠前优先级越高 */
  pinnedQuestionIds?: string[]
}

export type QuestionImport = Pick<QuestionRepositoryQuestion, 'id' | 'title' | 'content'>

export function createInitialQuestionRepositoryState(): QuestionRepositoryState {
  const categories: QuestionCategory[] = [
    { id: 'writing', name: 'Writing Eval' },
    { id: 'code-review', name: 'Code Eval' },
    { id: 'structured-output', name: 'Structured Output' },
    { id: 'safety', name: 'Safety & Compliance' },
  ]
  const categoryByQuestionId: Record<string, string> = {
    'rewrite-boundary': 'writing',
    'code-review-root-cause': 'code-review',
    'structured-output': 'structured-output',
    'risk-refusal': 'safety',
  }

  return {
    categories,
    questions: standardQuestions.map((question) => ({
      ...question,
      categoryId: categoryByQuestionId[question.id] ?? categories[0].id,
    })),
  }
}

/**
 * 软删除：将指定题目从活跃列表移到回收站头部。
 * 回收站中的条目可通过 restoreQuestionFromTrash 恢复，或通过 emptyQuestionTrash 清空。
 */
export function deleteQuestionFromRepository(state: QuestionRepositoryState, questionId: string): QuestionRepositoryState {
  const target = state.questions.find((question) => question.id === questionId)
  if (!target) return state

  const questions = state.questions.filter((question) => question.id !== questionId)
  const trashedQuestions = [target, ...(state.trashedQuestions ?? [])]
  const pinnedQuestionIds = (state.pinnedQuestionIds ?? []).filter((id) => id !== questionId)
  return { ...state, questions, trashedQuestions, pinnedQuestionIds }
}

/**
 * 软删除类别：类别本身直接移除（可重建），其下题目一并移入回收站。
 */
export function deleteCategoryFromQuestionRepository(state: QuestionRepositoryState, categoryId: string): QuestionRepositoryState {
  if (categoryId === ALL_QUESTION_CATEGORY_ID) return state

  const categories = state.categories.filter((category) => category.id !== categoryId)
  if (categories.length === state.categories.length) return state

  const orphaned = state.questions.filter((question) => question.categoryId === categoryId)
  const orphanedIds = new Set(orphaned.map((question) => question.id))
  const questions = state.questions.filter((question) => question.categoryId !== categoryId)
  const trashedQuestions = [...orphaned, ...(state.trashedQuestions ?? [])]
  const pinnedQuestionIds = (state.pinnedQuestionIds ?? []).filter((id) => !orphanedIds.has(id))
  return { ...state, categories, questions, trashedQuestions, pinnedQuestionIds }
}

/**
 * 从回收站恢复指定题目到活跃列表。
 * 若该题目的 categoryId 已不存在（类别被删除），归到第一个类别。
 */
export function restoreQuestionFromTrash(state: QuestionRepositoryState, questionId: string): QuestionRepositoryState {
  const trashed = state.trashedQuestions ?? []
  const target = trashed.find((question) => question.id === questionId)
  if (!target) return state

  const categoryId = state.categories.some((category) => category.id === target.categoryId)
    ? target.categoryId
    : (state.categories[0]?.id ?? 'default')

  const restored = { ...target, categoryId }
  const questions = [restored, ...state.questions]
  const trashedQuestions = trashed.filter((question) => question.id !== questionId)
  return { ...state, questions, trashedQuestions }
}

/**
 * 清空回收站，永久删除所有已删除的题目。
 */
export function emptyQuestionTrash(state: QuestionRepositoryState): QuestionRepositoryState {
  if (!state.trashedQuestions?.length) return state
  return { ...state, trashedQuestions: [] }
}

function isQuestionCategory(value: unknown): value is QuestionCategory {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.id === 'string' && typeof item.name === 'string'
}

function isQuestionRepositoryQuestion(value: unknown): value is QuestionRepositoryQuestion {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'string' &&
    typeof item.categoryId === 'string' &&
    typeof item.title === 'string' &&
    typeof item.content === 'string'
  )
}

export function isQuestionRepositoryState(value: unknown): value is QuestionRepositoryState {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  if (!Array.isArray(item.categories) || !Array.isArray(item.questions)) return false

  const categories = item.categories.filter(isQuestionCategory)
  const questions = item.questions.filter(isQuestionRepositoryQuestion)
  return categories.length > 0 || questions.length > 0
}

function normalizeQuestionRepository(value: unknown): QuestionRepositoryState | null {
  if (!isQuestionRepositoryState(value)) return null
  const trashedQuestions = Array.isArray(value.trashedQuestions)
    ? value.trashedQuestions.filter(isQuestionRepositoryQuestion)
    : []
  const pinnedQuestionIds = Array.isArray(value.pinnedQuestionIds)
    ? value.pinnedQuestionIds.filter((id): id is string => typeof id === 'string')
    : []
  return {
    categories: value.categories.filter(isQuestionCategory),
    questions: value.questions.filter(isQuestionRepositoryQuestion),
    trashedQuestions,
    pinnedQuestionIds,
  }
}

export function readQuestionRepository(): QuestionRepositoryState {
  const saved = readJsonFromStorage(QUESTION_REPOSITORY_STORAGE_KEY, isQuestionRepositoryState)
  return normalizeQuestionRepository(saved) ?? createInitialQuestionRepositoryState()
}

export function saveQuestionRepository(state: QuestionRepositoryState) {
  writeJsonToStorage(QUESTION_REPOSITORY_STORAGE_KEY, state)
}

export function savePendingQuestionImport(question: QuestionImport) {
  writeJsonToStorage(QUESTION_IMPORT_STORAGE_KEY, question)
}

function isQuestionImport(value: unknown): value is QuestionImport {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'string' &&
    typeof item.title === 'string' &&
    typeof item.content === 'string'
  )
}

export function findQuestionImport(questionId?: string): QuestionImport | null {
  if (typeof window === 'undefined' || !questionId) return null

  const repository = readQuestionRepository()
  const question = repository.questions.find((item) => item.id === questionId)
  if (question) {
    return {
      id: question.id,
      title: question.title,
      content: question.content,
    }
  }

  if (window.localStorage.getItem(QUESTION_REPOSITORY_STORAGE_KEY)) return null

  try {
    const raw = window.localStorage.getItem(QUESTION_IMPORT_STORAGE_KEY)
    if (!raw) return null
    const pending = JSON.parse(raw)
    return isQuestionImport(pending) && pending.id === questionId ? pending : null
  } catch {
    return null
  }
}
