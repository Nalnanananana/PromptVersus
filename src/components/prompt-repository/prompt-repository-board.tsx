'use client'

import { useEffect, useRef, useMemo, useState } from 'react'
import Link from 'next/link'
import { Books, Trash } from '@phosphor-icons/react'
import {
  deleteCategoryFromRepository,
  deletePromptFromRepository,
  readPromptRepository,
  restorePromptFromTrash,
  emptyPromptTrash,
  savePendingPromptImport,
  savePromptRepository,
  type PromptRepositoryPrompt,
  type PromptRepositoryState,
} from '@/lib/prompt-repository'
import { useLocale } from '@/lib/i18n/locale-context'
import { downloadFile } from '@/lib/storage/download'
import {
  promptsToJsonText,
  promptsToPlainText,
  parsePromptRepositoryState,
} from '@/lib/storage/repo-serialization'
import {
  makeRepositoryId,
  REPOSITORY_ALL_CATEGORY_ID,
  useRepositoryBoard,
  type RepositoryBoardConfig,
} from '../shared/use-repository-board'
import { RepositoryPagination } from '../shared/repository-pagination'
import { aishortCategoryId, loadAishortAssets, type AiShortPromptAsset } from '@/lib/data/aishort-prompt-assets'

const PROMPT_PAGE_SIZE = 60

function assetToPrompt(asset: AiShortPromptAsset): PromptRepositoryPrompt {
  return {
    id: asset.id,
    categoryId: aishortCategoryId(asset.categoryCode),
    title: asset.title,
    content: asset.content,
  }
}

function matchesPromptQuery(prompt: PromptRepositoryPrompt, query: string): boolean {
  if (!query) return true
  const haystack = `${prompt.title}\n${prompt.content}`.toLowerCase()
  return haystack.includes(query)
}

export function PromptRepositoryBoard() {
  const { t } = useLocale()
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 配置在组件内构建，使 createNewItem 可使用当前语言的默认文案。
  const promptBoardConfig = useMemo<
    RepositoryBoardConfig<PromptRepositoryPrompt, PromptRepositoryState>
  >(
    () => ({
      readState: readPromptRepository,
      saveState: savePromptRepository,
      deleteCategory: deleteCategoryFromRepository,
      deleteItem: deletePromptFromRepository,
      restoreItemFromTrash: restorePromptFromTrash,
      emptyTrash: emptyPromptTrash,
      getTrashedItems: (state) => state.trashedPrompts ?? [],
      addCategoryToState: (state, category) => ({ ...state, categories: [...state.categories, category] }),
      getCategories: (state) => state.categories,
      getItems: (state) => state.prompts,
      withItems: (state, prompts) => ({ ...state, prompts }),
      getItemCategoryId: (prompt) => prompt.categoryId,
      getItemId: (prompt) => prompt.id,
      getPinnedItemIds: (state) => state.pinnedPromptIds ?? [],
      withPinnedItemIds: (state, pinnedPromptIds) => ({ ...state, pinnedPromptIds }),
      createNewItem: (categoryId) => ({
        id: makeRepositoryId('prompt'),
        categoryId,
        title: t('promptRepo.newTitle'),
        content: t('promptRepo.newContent'),
      }),
    }),
    [t],
  )

  const board = useRepositoryBoard(promptBoardConfig)
  const {
    state,
    activeCategoryId,
    newCategoryName,
    editingId,
    draftTitle,
    draftContent,
    visibleItems: repositoryVisiblePrompts,
    trashedItems: trashedPrompts,
    pinnedItemIds: pinnedPromptIds,
    setNewCategoryName,
    setActiveCategoryId,
    setDraftTitle,
    setDraftContent,
    addCategory,
    beginEdit,
    cancelEdit,
    saveEdit,
    addItem: addPrompt,
    deleteItem: deletePrompt,
    mergeItems,
    toggleItemPin,
    confirmDeleteActiveCategory,
    restoreItem: restorePrompt,
    emptyTrash,
  } = board

  const [showTrash, setShowTrash] = useState(false)
  const [assetPrompts, setAssetPrompts] = useState<PromptRepositoryPrompt[]>([])
  const [hiddenAssetIds, setHiddenAssetIds] = useState<Set<string>>(() => new Set())
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [assetsLoading, setAssetsLoading] = useState(false)

  useEffect(() => {
    let alive = true
    setAssetsLoading(true)
    loadAishortAssets()
      .then((assets) => {
        if (!alive) return
        setAssetPrompts(assets.map(assetToPrompt))
      })
      .finally(() => {
        if (alive) setAssetsLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    setCurrentPage(1)
  }, [activeCategoryId, searchQuery])

  const repositoryPromptIds = useMemo(() => new Set(state.prompts.map((prompt) => prompt.id)), [state.prompts])

  const visibleAssetPrompts = useMemo(() => {
    return assetPrompts.filter((prompt) => {
      if (repositoryPromptIds.has(prompt.id) || hiddenAssetIds.has(prompt.id)) return false
      return activeCategoryId === REPOSITORY_ALL_CATEGORY_ID || prompt.categoryId === activeCategoryId
    })
  }, [activeCategoryId, assetPrompts, hiddenAssetIds, repositoryPromptIds])

  const normalizedSearchQuery = searchQuery.trim().toLowerCase()
  const filteredPrompts = useMemo(() => {
    return [...repositoryVisiblePrompts, ...visibleAssetPrompts].filter((prompt) =>
      matchesPromptQuery(prompt, normalizedSearchQuery),
    )
  }, [normalizedSearchQuery, repositoryVisiblePrompts, visibleAssetPrompts])
  const totalPages = Math.max(1, Math.ceil(filteredPrompts.length / PROMPT_PAGE_SIZE))

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages))
  }, [totalPages])

  const pageStart = (currentPage - 1) * PROMPT_PAGE_SIZE
  const paginatedPrompts = filteredPrompts.slice(pageStart, pageStart + PROMPT_PAGE_SIZE)
  const exportableState = useMemo<PromptRepositoryState>(() => {
    const exportedAssetPrompts = assetPrompts.filter(
      (prompt) => !repositoryPromptIds.has(prompt.id) && !hiddenAssetIds.has(prompt.id),
    )
    return { ...state, prompts: [...state.prompts, ...exportedAssetPrompts] }
  }, [assetPrompts, hiddenAssetIds, repositoryPromptIds, state])
  const pinnedPromptIdSet = useMemo(() => new Set(pinnedPromptIds), [pinnedPromptIds])

  function handleEmptyTrash() {
    if (!confirm(t('board.confirmEmptyTrash'))) return
    emptyTrash()
  }

  function rememberImport(prompt: PromptRepositoryPrompt) {
    savePendingPromptImport({ id: prompt.id, title: prompt.title, content: prompt.content })
  }

  function handleBeginEdit(prompt: PromptRepositoryPrompt) {
    if (!repositoryPromptIds.has(prompt.id)) {
      mergeItems([prompt])
    }
    beginEdit(prompt)
  }

  function handleDeletePrompt(prompt: PromptRepositoryPrompt) {
    if (repositoryPromptIds.has(prompt.id)) {
      deletePrompt(prompt.id)
      return
    }
    setHiddenAssetIds((prev) => {
      const next = new Set(prev)
      next.add(prompt.id)
      return next
    })
  }

  function handleTogglePromptPin(prompt: PromptRepositoryPrompt) {
    // 外部精选资产只在置顶时复制到本地仓库，避免批量写入 localStorage。
    toggleItemPin(prompt)
    setCurrentPage(1)
  }

  /* ---- 导出 ---- */
  function handleExportJson() {
    const filename = `prompt-repository-${new Date().toISOString().slice(0, 10)}.json`
    downloadFile(filename, promptsToJsonText(exportableState), 'application/json')
  }

  function handleExportTxt() {
    const filename = `prompt-repository-${new Date().toISOString().slice(0, 10)}.txt`
    downloadFile(filename, promptsToPlainText(exportableState), 'text/plain')
  }

  /* ---- 导入 ---- */
  function handleImportClick() {
    fileInputRef.current?.click()
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string)
        const parsedState = parsePromptRepositoryState(parsed)
        if (!parsedState) {
          alert(t('board.importFailed'))
          return
        }
        // mergeItems 按 id 去重，用当前已有 id 集合估算新增数量。
        const existingIds = new Set(state.prompts.map((p) => p.id))
        const addedCount = parsedState.prompts.filter((p) => !existingIds.has(p.id)).length
        mergeItems(parsedState.prompts)
        alert(t('board.importSuccess', { count: addedCount }))
      } catch {
        alert(t('board.importFailed'))
      }
    }
    reader.onerror = () => alert(t('board.importReadError'))
    reader.readAsText(file)

    // 重置 input value，使同一文件可重复选择
    event.target.value = ''
  }

  return (
    <div className="space-y-4">
      <div className="clay-card p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-semibold tracking-tight text-ink font-heading">
              <span className="flex h-9 w-9 items-center justify-center rounded-md border border-outline bg-paper-soft text-text-secondary">
                <Books size={22} weight="duotone" />
              </span>
              {t('promptRepo.title')}
            </h1>
            <p className="mt-1.5 text-sm font-normal text-text-secondary">{t('promptRepo.subtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setShowTrash((prev) => !prev)} className="flex min-h-8 items-center gap-1.5 rounded-md border border-outline bg-paper-soft px-3 py-2 text-sm font-medium text-text-secondary transition hover:bg-white hover:text-ink">
              <Trash size={16} weight="duotone" />
              {t('board.trash')}
              {trashedPrompts.length > 0 && <span className="rounded-full bg-rose px-1.5 text-xs font-semibold text-white">{trashedPrompts.length}</span>}
            </button>
            <button onClick={handleExportJson} className="min-h-8 rounded-md border border-outline bg-paper-soft px-3 py-2 text-sm font-medium text-text-secondary transition hover:bg-white hover:text-ink">{t('board.exportJson')}</button>
            <button onClick={handleExportTxt} className="min-h-8 rounded-md border border-outline bg-paper-soft px-3 py-2 text-sm font-medium text-text-secondary transition hover:bg-white hover:text-ink">{t('board.exportTxt')}</button>
            <button onClick={handleImportClick} className="min-h-8 rounded-md border border-outline bg-paper-soft px-3 py-2 text-sm font-medium text-text-secondary transition hover:bg-white hover:text-ink">{t('board.importJson')}</button>
            <button onClick={addPrompt} className="sticker-button sticker-button-cta px-4 py-2 text-sm">{t('promptRepo.add')}</button>
          </div>
        </div>
        {/* 隐藏的文件输入，供导入按钮触发 */}
        <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={handleFileChange} className="hidden" data-testid="prompt-import-input" />
      </div>

      {showTrash && (
        <div className="rounded-lg border border-outline bg-paper-soft p-3.5 text-sm font-normal text-ink">
          <div className="flex items-center justify-between">
            <p className="font-semibold">{t('board.trash')}</p>
            {trashedPrompts.length > 0 && (
              <button onClick={handleEmptyTrash} className="prompt-danger-button min-h-8 rounded-md px-3 text-sm font-medium">{t('board.emptyTrash')}</button>
            )}
          </div>
          {trashedPrompts.length === 0 ? (
            <p className="mt-2 text-sm font-normal text-text-muted">{t('board.trashEmpty')}</p>
          ) : (
            <div className="mt-2 space-y-1.5">
              {trashedPrompts.map((prompt) => (
                <div key={prompt.id} className="flex items-center justify-between rounded-md border border-outline bg-white px-3 py-2">
                  <span className="truncate text-sm font-normal text-text-secondary">{prompt.title}</span>
                  <button onClick={() => restorePrompt(prompt.id)} className="min-h-8 rounded-md border border-outline bg-white px-3 text-sm font-medium text-text-secondary transition hover:bg-paper-soft hover:text-ink">{t('board.restore')}</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="prompt-category-bar">
        <button onClick={() => setActiveCategoryId(REPOSITORY_ALL_CATEGORY_ID)} className={`prompt-category-button ${activeCategoryId === REPOSITORY_ALL_CATEGORY_ID ? 'prompt-category-button-active' : ''}`}>{t('board.all')}</button>
        {state.categories.map((category) => (
          <button key={category.id} onClick={() => setActiveCategoryId(category.id)} className={`prompt-category-button ${activeCategoryId === category.id ? 'prompt-category-button-active' : ''}`}>{category.name}</button>
        ))}
        <div className="prompt-category-add">
          {activeCategoryId !== REPOSITORY_ALL_CATEGORY_ID && <button onClick={confirmDeleteActiveCategory} className="prompt-danger-button">{t('board.deleteCategory')}</button>}
          <input value={newCategoryName} onChange={(event) => setNewCategoryName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') addCategory() }} placeholder={t('board.addCategoryPlaceholder')} />
          <button onClick={addCategory}>{t('board.add')}</button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-outline bg-paper-soft p-3">
        <input
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder={t('promptRepo.searchPlaceholder')}
          className="min-h-9 flex-1 rounded-md border border-outline bg-white px-3 text-sm font-normal text-ink outline-none transition placeholder:text-text-muted focus:border-outline-strong focus:shadow-[0_0_0_3px_rgba(24,24,27,0.08)]"
        />
        <p className="text-sm font-normal text-text-muted">
          {t('promptRepo.countSummary', { total: filteredPrompts.length, shown: paginatedPrompts.length })}
          {assetsLoading ? t('promptRepo.assetsLoading') : ''}
        </p>
      </div>

      <div className="prompt-card-grid">
        {paginatedPrompts.map((prompt) => {
          const isEditing = editingId === prompt.id
          return (
            <article key={prompt.id} className="prompt-card-fixed">
              {isEditing ? (
                <>
                  <input value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} className="prompt-card-title-input" />
                  <textarea value={draftContent} onChange={(event) => setDraftContent(event.target.value)} className="prompt-card-content-input" />
                  <div className="prompt-card-actions">
                    <button onClick={() => saveEdit(prompt.id)}>{t('board.save')}</button>
                    <button onClick={cancelEdit}>{t('board.cancel')}</button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <h2>{prompt.title}</h2>
                    <button
                      onClick={() => handleTogglePromptPin(prompt)}
                      aria-label={`${pinnedPromptIdSet.has(prompt.id) ? t('board.unpin') : t('board.pin')} ${prompt.title}`}
                      aria-pressed={pinnedPromptIdSet.has(prompt.id)}
                      title={pinnedPromptIdSet.has(prompt.id) ? t('board.unpin') : t('board.pin')}
                      className={`rounded-md border px-2 py-0.5 text-sm transition ${
                        pinnedPromptIdSet.has(prompt.id)
                          ? 'border-orange/30 bg-orange-bg text-orange-deep'
                          : 'border-outline bg-white text-text-muted hover:bg-paper-soft hover:text-ink'
                      }`}
                    >
                      ★
                    </button>
                  </div>
                  <p>{prompt.content}</p>
                  <div className="prompt-card-actions">
                    <button onClick={() => handleDeletePrompt(prompt)} className="prompt-danger-button">{t('board.delete')}</button>
                    <button onClick={() => handleBeginEdit(prompt)}>{t('board.edit')}</button>
                    <Link href={`/?importPromptId=${prompt.id}`} onClick={() => rememberImport(prompt)}>{t('board.import')}</Link>
                  </div>
                </>
              )}
            </article>
          )
        })}
      </div>

      <RepositoryPagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={filteredPrompts.length}
        visibleItems={paginatedPrompts.length}
        onPageChange={setCurrentPage}
      />
    </div>
  )
}