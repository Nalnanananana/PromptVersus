import { promptVersions } from '@/lib/data/prompt-data'
import { getPromptTemplates } from './prompt-templates'
import { readJsonFromStorage, writeJsonToStorage } from '@/lib/storage/safe-local-storage'

export const PROMPT_REPOSITORY_STORAGE_KEY = 'promptops.promptRepository'
export const PROMPT_IMPORT_STORAGE_KEY = 'promptops.pendingPromptImport'
export const ALL_PROMPT_CATEGORY_ID = 'all'

export type PromptCategory = {
  id: string
  name: string
}

export type PromptRepositoryPrompt = {
  id: string
  categoryId: string
  title: string
  content: string
}

export type PromptRepositoryState = {
  categories: PromptCategory[]
  prompts: PromptRepositoryPrompt[]
  /** 回收站：被删除的 prompt，可恢复或清空 */
  trashedPrompts?: PromptRepositoryPrompt[]
  /** 置顶 prompt id，顺序越靠前优先级越高 */
  pinnedPromptIds?: string[]
}

export type PromptImport = Pick<PromptRepositoryPrompt, 'id' | 'title' | 'content'>

export function createInitialPromptRepositoryState(): PromptRepositoryState {
  const categories: PromptCategory[] = [
    // 保留旧分类，避免用户已有工作流和旧导入数据失效。
    { id: 'writing', name: 'Writing' },
    { id: 'code-review', name: 'Code Review' },
    { id: 'cat-writing', name: 'Content & Writing' },
    { id: 'cat-academic', name: 'Academic & Research' },
    { id: 'cat-code', name: 'Coding & Software Engineering' },
    { id: 'cat-multimodal', name: 'Visual & Multimedia' },
    { id: 'cat-business', name: 'Business, Marketing & Growth' },
    { id: 'cat-product', name: 'Product, Design & App Building' },
    { id: 'cat-office', name: 'Office & Knowledge Management' },
    { id: 'cat-education', name: 'Education & Training' },
    { id: 'cat-translation', name: 'Translation & Language' },
    { id: 'cat-personal', name: 'Consulting & Personal' },
    { id: 'cat-prompt-engineering', name: 'Prompt Engineering & Agents' },
    { id: 'cat-uncategorized', name: 'Uncategorized / Review' },
  ]
  const prompts: PromptRepositoryPrompt[] = [
    ...promptVersions.map((prompt) => ({
      id: prompt.id,
      categoryId: prompt.promptId === 'code-review' ? 'code-review' : 'writing',
      title: prompt.name,
      content: prompt.content,
    })),
    ...getPromptTemplates(),
  ]
  return { categories, prompts }
}

/**
 * 软删除：将指定 prompt 从活跃列表移到回收站头部。
 * 回收站中的条目可通过 restorePromptFromTrash 恢复，或通过 emptyPromptTrash 清空。
 */
export function deletePromptFromRepository(state: PromptRepositoryState, promptId: string): PromptRepositoryState {
  const target = state.prompts.find((prompt) => prompt.id === promptId)
  if (!target) return state

  const prompts = state.prompts.filter((prompt) => prompt.id !== promptId)
  const trashedPrompts = [target, ...(state.trashedPrompts ?? [])]
  const pinnedPromptIds = (state.pinnedPromptIds ?? []).filter((id) => id !== promptId)
  return { ...state, prompts, trashedPrompts, pinnedPromptIds }
}

/**
 * 软删除类别：类别本身直接移除（可重建），其下 prompt 一并移入回收站。
 */
export function deleteCategoryFromRepository(state: PromptRepositoryState, categoryId: string): PromptRepositoryState {
  if (categoryId === ALL_PROMPT_CATEGORY_ID) return state

  const categories = state.categories.filter((category) => category.id !== categoryId)
  if (categories.length === state.categories.length) return state

  const orphaned = state.prompts.filter((prompt) => prompt.categoryId === categoryId)
  const orphanedIds = new Set(orphaned.map((prompt) => prompt.id))
  const prompts = state.prompts.filter((prompt) => prompt.categoryId !== categoryId)
  const trashedPrompts = [...orphaned, ...(state.trashedPrompts ?? [])]
  const pinnedPromptIds = (state.pinnedPromptIds ?? []).filter((id) => !orphanedIds.has(id))
  return { ...state, categories, prompts, trashedPrompts, pinnedPromptIds }
}

/**
 * 从回收站恢复指定 prompt 到活跃列表。
 * 若该 prompt 的 categoryId 已不存在（类别被删除），归到第一个类别。
 */
export function restorePromptFromTrash(state: PromptRepositoryState, promptId: string): PromptRepositoryState {
  const trashed = state.trashedPrompts ?? []
  const target = trashed.find((prompt) => prompt.id === promptId)
  if (!target) return state

  const categoryId = state.categories.some((category) => category.id === target.categoryId)
    ? target.categoryId
    : (state.categories[0]?.id ?? 'default')

  const restored = { ...target, categoryId }
  const prompts = [restored, ...state.prompts]
  const trashedPrompts = trashed.filter((prompt) => prompt.id !== promptId)
  return { ...state, prompts, trashedPrompts }
}

/**
 * 清空回收站，永久删除所有已删除的 prompt。
 */
export function emptyPromptTrash(state: PromptRepositoryState): PromptRepositoryState {
  if (!state.trashedPrompts?.length) return state
  return { ...state, trashedPrompts: [] }
}

function isPromptCategory(value: unknown): value is PromptCategory {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.id === 'string' && typeof item.name === 'string'
}

function isPromptRepositoryPrompt(value: unknown): value is PromptRepositoryPrompt {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.id === 'string' && typeof item.categoryId === 'string' && typeof item.title === 'string' && typeof item.content === 'string'
}

export function isPromptRepositoryState(value: unknown): value is PromptRepositoryState {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  if (!Array.isArray(item.categories) || !Array.isArray(item.prompts)) return false

  const categories = item.categories.filter(isPromptCategory)
  const prompts = item.prompts.filter(isPromptRepositoryPrompt)
  return categories.length > 0 || prompts.length > 0
}

function normalizePromptRepository(value: unknown): PromptRepositoryState | null {
  if (!isPromptRepositoryState(value)) return null
  const trashedPrompts = Array.isArray(value.trashedPrompts)
    ? value.trashedPrompts.filter(isPromptRepositoryPrompt)
    : []
  const pinnedPromptIds = Array.isArray(value.pinnedPromptIds)
    ? value.pinnedPromptIds.filter((id): id is string => typeof id === 'string')
    : []
  return {
    categories: value.categories.filter(isPromptCategory),
    prompts: value.prompts.filter(isPromptRepositoryPrompt),
    trashedPrompts,
    pinnedPromptIds,
  }
}

export function readPromptRepository(): PromptRepositoryState {
  const saved = readJsonFromStorage(PROMPT_REPOSITORY_STORAGE_KEY, isPromptRepositoryState)
  return normalizePromptRepository(saved) ?? createInitialPromptRepositoryState()
}

export function savePromptRepository(state: PromptRepositoryState) {
  writeJsonToStorage(PROMPT_REPOSITORY_STORAGE_KEY, state)
}

/** 默认收纳优化产物的分类；不存在时回退到未分类。 */
const OPTIMIZED_PROMPT_CATEGORY_ID = 'cat-prompt-engineering'

/**
 * 纯函数：把一条新 prompt 插入到活跃列表头部。
 * 目标分类不存在时落到"未分类/待复核"，避免产生悬空 categoryId。
 */
export function addPromptToRepository(
  state: PromptRepositoryState,
  prompt: { title: string; content: string },
  categoryId: string = OPTIMIZED_PROMPT_CATEGORY_ID,
): PromptRepositoryState {
  const resolvedCategory = state.categories.some((c) => c.id === categoryId)
    ? categoryId
    : 'cat-uncategorized'
  const newPrompt: PromptRepositoryPrompt = {
    id: `prompt-${Date.now()}`,
    categoryId: resolvedCategory,
    title: prompt.title,
    content: prompt.content,
  }
  return { ...state, prompts: [newPrompt, ...state.prompts] }
}

/** 读取仓库、插入一条 prompt 并落盘，返回新建的 prompt id。 */
export function saveOptimizedPromptToRepository(prompt: { title: string; content: string }): void {
  const next = addPromptToRepository(readPromptRepository(), prompt)
  savePromptRepository(next)
}

export function savePendingPromptImport(prompt: PromptImport) {
  writeJsonToStorage(PROMPT_IMPORT_STORAGE_KEY, prompt)
}

export function findPromptImport(promptId?: string): PromptImport | null {
  if (typeof window === 'undefined' || !promptId) return null

  const repository = readPromptRepository()
  const prompt = repository.prompts.find((item) => item.id === promptId)
  if (prompt) return { id: prompt.id, title: prompt.title, content: prompt.content }

  try {
    const raw = window.localStorage.getItem(PROMPT_IMPORT_STORAGE_KEY)
    if (!raw) return null
    const pending = JSON.parse(raw) as PromptImport
    if (pending.id === promptId && pending.title && pending.content) return pending
  } catch {
    return null
  }

  return null
}
