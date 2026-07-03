'use client'

import { useEffect, useMemo, useState } from 'react'

/**
 * 通用仓库看板 hook — 抽象 prompt-repository 和 question-repository 的公共逻辑。
 *
 * 泛型参数：
 * - T  — 条目类型（如 PromptRepositoryPrompt / QuestionRepositoryQuestion）
 * - S  — 仓库状态类型（如 PromptRepositoryState / QuestionRepositoryState）
 *
 * 配置项通过 RepositoryBoardConfig 传入，覆盖两种仓库的差异。
 */

export type RepositoryBoardConfig<T, S> = {
  /** 从 localStorage 读取仓库状态 */
  readState: () => S
  /** 将仓库状态写入 localStorage */
  saveState: (state: S) => void
  /** 从状态中软删除指定分类（其条目一并入回收站），返回新状态 */
  deleteCategory: (state: S, categoryId: string) => S
  /** 从状态中软删除指定条目（移入回收站），返回新状态 */
  deleteItem: (state: S, itemId: string) => S
  /** 从回收站恢复指定条目到活跃列表（categoryId 失效时归并到第一个类别） */
  restoreItemFromTrash: (state: S, itemId: string) => S
  /** 清空回收站，永久删除所有已删除条目 */
  emptyTrash: (state: S) => S
  /** 从状态中提取回收站条目列表 */
  getTrashedItems: (state: S) => T[]
  /** 向状态中添加新分类 */
  addCategoryToState: (state: S, category: { id: string; name: string }) => S
  /** 从状态中提取分类列表 */
  getCategories: (state: S) => Array<{ id: string; name: string }>
  /** 从状态中提取条目列表 */
  getItems: (state: S) => T[]
  /** 用新条目列表更新状态 */
  withItems: (state: S, items: T[]) => S
  /** 获取条目的 categoryId */
  getItemCategoryId: (item: T) => string
  /** 创建新条目的工厂函数 */
  createNewItem: (categoryId: string) => T
  /** 条目 id 字段名（用于 map key） */
  getItemId: (item: T) => string
  /** 从状态中读取置顶条目 id；不配置则不启用置顶排序 */
  getPinnedItemIds?: (state: S) => string[]
  /** 用新的置顶 id 列表更新状态 */
  withPinnedItemIds?: (state: S, pinnedIds: string[]) => S
}

export type RepositoryBoardReturn<T, S> = {
  state: S
  activeCategoryId: string
  newCategoryName: string
  editingId: string | null
  draftTitle: string
  draftContent: string
  confirmingCategoryDelete: boolean
  visibleItems: T[]
  activeCategoryItemCount: number
  /** 回收站中的条目列表（只读，供 UI 渲染） */
  trashedItems: T[]
  /** 当前被置顶的条目 id，用于按钮明暗态和排序 */
  pinnedItemIds: string[]
  setNewCategoryName: (name: string) => void
  setActiveCategoryId: (id: string) => void
  setDraftTitle: (title: string) => void
  setDraftContent: (content: string) => void
  addCategory: () => void
  beginEdit: (item: T) => void
  cancelEdit: () => void
  saveEdit: (itemId: string) => void
  addItem: () => void
  deleteItem: (itemId: string) => void
  requestDeleteActiveCategory: () => void
  confirmDeleteActiveCategory: () => void
  cancelDeleteActiveCategory: () => void
  /** 从回收站恢复指定条目 */
  restoreItem: (itemId: string) => void
  /** 清空回收站 */
  emptyTrash: () => void
  /** 更新单个条目的字段（saveEdit 内部调用） */
  updateItem: (itemId: string, patch: Partial<T>) => void
  /** 按 id 去重合并导入条目（已有 id 跳过，新 id prepend 到列表头部） */
  mergeItems: (newItems: T[]) => void
  /** 将指定条目移动到活跃列表最前面，并持久化顺序 */
  moveItemToTop: (itemId: string) => void
  /** 切换置顶状态；若传入的条目不在仓库中，会先插入再置顶 */
  toggleItemPin: (item: T) => void
}

/** 生成带前缀的唯一 ID */
export function makeRepositoryId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

const ALL_CATEGORY_ID = 'all'

export function useRepositoryBoard<T, S>(
  config: RepositoryBoardConfig<T, S>,
): RepositoryBoardReturn<T, S> {
  const [state, setState] = useState<S>(() => config.readState())
  const [activeCategoryId, setActiveCategoryIdState] = useState(ALL_CATEGORY_ID)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftContent, setDraftContent] = useState('')
  const [confirmingCategoryDelete, setConfirmingCategoryDelete] = useState(false)

  useEffect(() => {
    setState(config.readState())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function updateState(next: S) {
    setState(next)
    config.saveState(next)
  }

  function setActiveCategoryId(id: string) {
    setActiveCategoryIdState(id)
    setConfirmingCategoryDelete(false)
  }

  const pinnedItemIds = useMemo(() => config.getPinnedItemIds?.(state) ?? [], [config, state])

  const visibleItems = useMemo(() => {
    const items = config.getItems(state)
    const scopedItems = activeCategoryId === ALL_CATEGORY_ID
      ? items
      : items.filter((item) => config.getItemCategoryId(item) === activeCategoryId)

    if (pinnedItemIds.length === 0) return scopedItems

    const itemById = new Map(scopedItems.map((item) => [config.getItemId(item), item]))
    const pinned = pinnedItemIds.flatMap((id) => {
      const item = itemById.get(id)
      return item ? [item] : []
    })
    const pinnedSet = new Set(pinned.map(config.getItemId))
    return [...pinned, ...scopedItems.filter((item) => !pinnedSet.has(config.getItemId(item)))]
  }, [activeCategoryId, config, pinnedItemIds, state])

  const activeCategoryItemCount =
    activeCategoryId === ALL_CATEGORY_ID
      ? 0
      : config.getItems(state).filter((item) => config.getItemCategoryId(item) === activeCategoryId).length

  function makeId(prefix: string): string {
    return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
  }

  function addCategory() {
    const name = newCategoryName.trim()
    if (!name) return
    const category = { id: makeRepositoryId('category'), name }
    updateState(config.addCategoryToState(state, category))
    setActiveCategoryId(category.id)
    setNewCategoryName('')
  }

  function beginEdit(item: T) {
    setEditingId(config.getItemId(item))
    setDraftTitle((item as Record<string, unknown>).title as string)
    setDraftContent((item as Record<string, unknown>).content as string)
  }

  function cancelEdit() {
    setEditingId(null)
    setDraftTitle('')
    setDraftContent('')
  }

  function updateItem(itemId: string, patch: Partial<T>) {
    const items = config.getItems(state).map((item) =>
      config.getItemId(item) === itemId ? { ...item, ...patch } : item,
    )
    updateState(config.withItems(state, items))
  }

  function saveEdit(itemId: string) {
    const title = draftTitle.trim()
    const content = draftContent.trim()
    if (!title || !content) return
    updateItem(itemId, { title, content } as unknown as Partial<T>)
    cancelEdit()
  }

  function addItem() {
    const fallbackCategory = config.getCategories(state)[0]?.id ?? 'default'
    const categoryId = activeCategoryId === ALL_CATEGORY_ID ? fallbackCategory : activeCategoryId
    const newItem = config.createNewItem(categoryId)
    const items = [newItem, ...config.getItems(state)]
    updateState(config.withItems(state, items))
    setEditingId(config.getItemId(newItem))
    setDraftTitle((newItem as Record<string, unknown>).title as string)
    setDraftContent((newItem as Record<string, unknown>).content as string)
  }

  function deleteItem(itemId: string) {
    updateState(config.deleteItem(state, itemId))
    if (editingId === itemId) cancelEdit()
  }

  /**
   * 按 getItemId 去重合并导入条目。
   * 已有 id 跳过（不覆盖），新 id prepend 到列表头部。
   * 导入条目的 categoryId 如果在现有分类中不存在，会被归到第一个分类。
   */
  function mergeItems(newItems: T[]) {
    if (newItems.length === 0) return
    const existingIds = new Set(config.getItems(state).map(config.getItemId))
    const categoryIds = new Set(config.getCategories(state).map((c) => c.id))
    const firstCategoryId = config.getCategories(state)[0]?.id ?? 'default'

    const toAdd: T[] = []
    for (const item of newItems) {
      if (existingIds.has(config.getItemId(item))) continue
      // 确保 categoryId 有效，无效则归到第一个分类
      const itemCategoryId = config.getItemCategoryId(item)
      if (!categoryIds.has(itemCategoryId)) {
        // 用 spread 覆盖 categoryId，保持类型安全
        ;(item as Record<string, unknown>).categoryId = firstCategoryId
      }
      toAdd.push(item)
    }
    if (toAdd.length === 0) return
    const items = [...toAdd, ...config.getItems(state)]
    updateState(config.withItems(state, items))
  }

  function moveItemToTop(itemId: string) {
    const items = config.getItems(state)
    const target = items.find((item) => config.getItemId(item) === itemId)
    if (!target) return

    const reordered = [target, ...items.filter((item) => config.getItemId(item) !== itemId)]
    updateState(config.withItems(state, reordered))
  }

  function toggleItemPin(item: T) {
    if (!config.withPinnedItemIds) return

    const itemId = config.getItemId(item)
    const items = config.getItems(state)
    const exists = items.some((storedItem) => config.getItemId(storedItem) === itemId)
    const nextState = exists ? state : config.withItems(state, [item, ...items])
    const pinnedIds = config.getPinnedItemIds?.(nextState) ?? []
    const isPinned = pinnedIds.includes(itemId)
    const nextPinnedIds = isPinned
      ? pinnedIds.filter((id) => id !== itemId)
      : [itemId, ...pinnedIds.filter((id) => id !== itemId)]

    updateState(config.withPinnedItemIds(nextState, nextPinnedIds))
  }

  function requestDeleteActiveCategory() {
    if (activeCategoryId === ALL_CATEGORY_ID) return
    setConfirmingCategoryDelete(true)
  }

  function confirmDeleteActiveCategory() {
    if (activeCategoryId === ALL_CATEGORY_ID) return
    updateState(config.deleteCategory(state, activeCategoryId))
    setActiveCategoryIdState(ALL_CATEGORY_ID)
    setConfirmingCategoryDelete(false)
    cancelEdit()
  }

  function cancelDeleteActiveCategory() {
    setConfirmingCategoryDelete(false)
  }

  /** 从回收站恢复指定条目到活跃列表 */
  function restoreItem(itemId: string) {
    updateState(config.restoreItemFromTrash(state, itemId))
  }

  /** 清空回收站，永久删除所有已删除条目 */
  function emptyTrash() {
    updateState(config.emptyTrash(state))
  }

  const trashedItems = useMemo(() => config.getTrashedItems(state), [config, state])

  return {
    state,
    activeCategoryId,
    newCategoryName,
    editingId,
    draftTitle,
    draftContent,
    confirmingCategoryDelete,
    visibleItems,
    activeCategoryItemCount,
    trashedItems,
    pinnedItemIds,
    setNewCategoryName,
    setActiveCategoryId,
    addCategory,
    beginEdit,
    cancelEdit,
    saveEdit,
    addItem,
    deleteItem,
    requestDeleteActiveCategory,
    confirmDeleteActiveCategory,
    cancelDeleteActiveCategory,
    restoreItem,
    emptyTrash,
    updateItem,
    mergeItems,
    moveItemToTop,
    toggleItemPin,
    setDraftTitle,
    setDraftContent,
  }
}

export { ALL_CATEGORY_ID as REPOSITORY_ALL_CATEGORY_ID }
