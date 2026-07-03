'use client'

import { useEffect, useRef, useMemo, useState } from 'react'
import Link from 'next/link'
import { Brain, Trash } from '@phosphor-icons/react'
import {
  deleteCategoryFromQuestionRepository,
  deleteQuestionFromRepository,
  readQuestionRepository,
  restoreQuestionFromTrash,
  emptyQuestionTrash,
  savePendingQuestionImport,
  saveQuestionRepository,
  type QuestionRepositoryQuestion,
  type QuestionRepositoryState,
} from '@/lib/question-repository'
import { useLocale } from '@/lib/i18n/locale-context'
import { downloadFile } from '@/lib/storage/download'
import {
  questionsToJsonText,
  questionsToPlainText,
  parseQuestionRepositoryState,
} from '@/lib/storage/repo-serialization'
import {
  makeRepositoryId,
  REPOSITORY_ALL_CATEGORY_ID,
  useRepositoryBoard,
  type RepositoryBoardConfig,
} from '../shared/use-repository-board'
import { RepositoryPagination } from '../shared/repository-pagination'

const QUESTION_PAGE_SIZE = 60

export function QuestionRepositoryBoard() {
  const { t } = useLocale()
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 配置在组件内构建，使 createNewItem 可使用当前语言的默认文案。
  const questionBoardConfig = useMemo<
    RepositoryBoardConfig<QuestionRepositoryQuestion, QuestionRepositoryState>
  >(
    () => ({
      readState: readQuestionRepository,
      saveState: saveQuestionRepository,
      deleteCategory: deleteCategoryFromQuestionRepository,
      deleteItem: deleteQuestionFromRepository,
      restoreItemFromTrash: restoreQuestionFromTrash,
      emptyTrash: emptyQuestionTrash,
      getTrashedItems: (state) => state.trashedQuestions ?? [],
      addCategoryToState: (state, category) => ({ ...state, categories: [...state.categories, category] }),
      getCategories: (state) => state.categories,
      getItems: (state) => state.questions,
      withItems: (state, questions) => ({ ...state, questions }),
      getItemCategoryId: (question) => question.categoryId,
      getItemId: (question) => question.id,
      getPinnedItemIds: (state) => state.pinnedQuestionIds ?? [],
      withPinnedItemIds: (state, pinnedQuestionIds) => ({ ...state, pinnedQuestionIds }),
      createNewItem: (categoryId) => ({
        id: makeRepositoryId('question'),
        categoryId,
        title: t('questionRepo.newTitle'),
        content: t('questionRepo.newContent'),
        evaluationFocus: [t('questionRepo.newFocus')],
      }),
    }),
    [t],
  )

  const board = useRepositoryBoard(questionBoardConfig)
  const {
    state,
    activeCategoryId,
    newCategoryName,
    editingId,
    draftTitle,
    draftContent,
    confirmingCategoryDelete,
    visibleItems: visibleQuestions,
    activeCategoryItemCount,
    trashedItems: trashedQuestions,
    pinnedItemIds: pinnedQuestionIds,
    setNewCategoryName,
    setActiveCategoryId,
    setDraftTitle,
    setDraftContent,
    addCategory,
    beginEdit,
    cancelEdit,
    saveEdit,
    addItem: addQuestion,
    deleteItem: deleteQuestion,
    mergeItems,
    toggleItemPin,
    requestDeleteActiveCategory,
    confirmDeleteActiveCategory,
    cancelDeleteActiveCategory,
    restoreItem: restoreQuestion,
    emptyTrash,
  } = board

  const [showTrash, setShowTrash] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => {
    setCurrentPage(1)
  }, [activeCategoryId])

  const totalPages = Math.max(1, Math.ceil(visibleQuestions.length / QUESTION_PAGE_SIZE))

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages))
  }, [totalPages])

  const pageStart = (currentPage - 1) * QUESTION_PAGE_SIZE
  const paginatedQuestions = visibleQuestions.slice(pageStart, pageStart + QUESTION_PAGE_SIZE)
  const pinnedQuestionIdSet = useMemo(() => new Set(pinnedQuestionIds), [pinnedQuestionIds])

  function handleEmptyTrash() {
    if (!confirm(t('board.confirmEmptyTrash'))) return
    emptyTrash()
  }

  function rememberImport(question: QuestionRepositoryQuestion) {
    savePendingQuestionImport({
      id: question.id,
      title: question.title,
      content: question.content,
    })
  }

  function handleToggleQuestionPin(question: QuestionRepositoryQuestion) {
    toggleItemPin(question)
    setCurrentPage(1)
  }

  /* ---- 导出 ---- */
  function handleExportJson() {
    const filename = `question-repository-${new Date().toISOString().slice(0, 10)}.json`
    downloadFile(filename, questionsToJsonText(state), 'application/json')
  }

  function handleExportTxt() {
    const filename = `question-repository-${new Date().toISOString().slice(0, 10)}.txt`
    downloadFile(filename, questionsToPlainText(state), 'text/plain')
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
        const parsedState = parseQuestionRepositoryState(parsed)
        if (!parsedState) {
          alert(t('board.importFailed'))
          return
        }
        // mergeItems 按 id 去重，用当前已有 id 集合估算新增数量。
        const existingIds = new Set(state.questions.map((q) => q.id))
        const addedCount = parsedState.questions.filter((q) => !existingIds.has(q.id)).length
        mergeItems(parsedState.questions)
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
                <Brain size={22} weight="duotone" />
              </span>
              {t('questionRepo.title')}
            </h1>
            <p className="mt-1.5 text-sm font-normal text-text-secondary">{t('questionRepo.subtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setShowTrash((prev) => !prev)} className="flex min-h-8 items-center gap-1.5 rounded-md border border-outline bg-paper-soft px-3 py-2 text-sm font-medium text-text-secondary transition hover:bg-white hover:text-ink">
              <Trash size={16} weight="duotone" />
              {t('board.trash')}
              {trashedQuestions.length > 0 && <span className="rounded-full bg-rose px-1.5 text-xs font-semibold text-white">{trashedQuestions.length}</span>}
            </button>
            <button onClick={handleExportJson} className="min-h-8 rounded-md border border-outline bg-paper-soft px-3 py-2 text-sm font-medium text-text-secondary transition hover:bg-white hover:text-ink">{t('board.exportJson')}</button>
            <button onClick={handleExportTxt} className="min-h-8 rounded-md border border-outline bg-paper-soft px-3 py-2 text-sm font-medium text-text-secondary transition hover:bg-white hover:text-ink">{t('board.exportTxt')}</button>
            <button onClick={handleImportClick} className="min-h-8 rounded-md border border-outline bg-paper-soft px-3 py-2 text-sm font-medium text-text-secondary transition hover:bg-white hover:text-ink">{t('board.importJson')}</button>
            <button onClick={addQuestion} className="sticker-button sticker-button-cta px-4 py-2 text-sm">{t('questionRepo.add')}</button>
          </div>
        </div>
        {/* 隐藏的文件输入，供导入按钮触发 */}
        <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={handleFileChange} className="hidden" data-testid="question-import-input" />
      </div>

      {showTrash && (
        <div className="rounded-lg border border-outline bg-paper-soft p-3.5 text-sm font-normal text-ink">
          <div className="flex items-center justify-between">
            <p className="font-semibold">{t('board.trash')}</p>
            {trashedQuestions.length > 0 && (
              <button onClick={handleEmptyTrash} className="prompt-danger-button min-h-8 rounded-md px-3 text-sm font-medium">{t('board.emptyTrash')}</button>
            )}
          </div>
          {trashedQuestions.length === 0 ? (
            <p className="mt-2 text-sm font-normal text-text-muted">{t('board.trashEmpty')}</p>
          ) : (
            <div className="mt-2 space-y-1.5">
              {trashedQuestions.map((question) => (
                <div key={question.id} className="flex items-center justify-between rounded-md border border-outline bg-white px-3 py-2">
                  <span className="truncate text-sm font-normal text-text-secondary">{question.title}</span>
                  <button onClick={() => restoreQuestion(question.id)} className="min-h-8 rounded-md border border-outline bg-white px-3 text-sm font-medium text-text-secondary transition hover:bg-paper-soft hover:text-ink">{t('board.restore')}</button>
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
          {activeCategoryId !== REPOSITORY_ALL_CATEGORY_ID && <button onClick={requestDeleteActiveCategory} className="prompt-danger-button">{t('board.deleteCategory')}</button>}
          <input value={newCategoryName} onChange={(event) => setNewCategoryName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') addCategory() }} placeholder={t('board.addCategoryPlaceholder')} />
          <button onClick={addCategory}>{t('board.add')}</button>
        </div>
      </div>

      {confirmingCategoryDelete && (
        <div className="rounded-lg border border-rose/30 bg-rose-bg p-3.5 text-sm font-normal text-ink">
          <p className="font-semibold text-rose">{t('questionRepo.confirmDelete', { count: activeCategoryItemCount })}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={confirmDeleteActiveCategory} className="prompt-danger-button min-h-8 rounded-md px-3 text-sm font-medium">{t('questionRepo.confirmDeleteBtn')}</button>
            <button onClick={cancelDeleteActiveCategory} className="min-h-8 rounded-md border border-outline bg-paper-soft px-3 text-sm font-medium text-text-secondary transition hover:bg-white hover:text-ink">{t('board.cancel')}</button>
          </div>
        </div>
      )}

      <div className="prompt-card-grid">
        {paginatedQuestions.map((question) => {
          const isEditing = editingId === question.id
          return (
            <article key={question.id} className="prompt-card-fixed">
              {isEditing ? (
                <>
                  <input value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} className="prompt-card-title-input" />
                  <textarea value={draftContent} onChange={(event) => setDraftContent(event.target.value)} className="prompt-card-content-input" />
                  <div className="prompt-card-actions">
                    <button onClick={() => saveEdit(question.id)}>{t('board.save')}</button>
                    <button onClick={cancelEdit}>{t('board.cancel')}</button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <h2>{question.title}</h2>
                    <button
                      onClick={() => handleToggleQuestionPin(question)}
                      aria-label={`${pinnedQuestionIdSet.has(question.id) ? t('board.unpin') : t('board.pin')} ${question.title}`}
                      aria-pressed={pinnedQuestionIdSet.has(question.id)}
                      title={pinnedQuestionIdSet.has(question.id) ? t('board.unpin') : t('board.pin')}
                      className={`rounded-md border px-2 py-0.5 text-sm transition ${
                        pinnedQuestionIdSet.has(question.id)
                          ? 'border-orange/30 bg-orange-bg text-orange-deep'
                          : 'border-outline bg-white text-text-muted hover:bg-paper-soft hover:text-ink'
                      }`}
                    >
                      ★
                    </button>
                  </div>
                  <p>{question.content}</p>
                  <div className="prompt-card-actions">
                    <button onClick={() => deleteQuestion(question.id)} className="prompt-danger-button">{t('board.delete')}</button>
                    <button onClick={() => beginEdit(question)}>{t('board.edit')}</button>
                    <Link href={`/?importQuestionId=${question.id}`} onClick={() => rememberImport(question)}>{t('board.import')}</Link>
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
        totalItems={visibleQuestions.length}
        visibleItems={paginatedQuestions.length}
        onPageChange={setCurrentPage}
      />
    </div>
  )
}