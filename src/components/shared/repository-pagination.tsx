'use client'

import { useLocale } from '@/lib/i18n/locale-context'

type RepositoryPaginationProps = {
  currentPage: number
  totalPages: number
  totalItems: number
  visibleItems: number
  onPageChange: (page: number) => void
}

/**
 * 仓库底部分页控件。
 *
 * 只渲染在仓库列表底部，避免把翻页入口散落到单个卡片中。
 * 页码输入会被限制在 1..totalPages，保证不会跳到空页。
 */
export function RepositoryPagination({
  currentPage,
  totalPages,
  totalItems,
  visibleItems,
  onPageChange,
}: RepositoryPaginationProps) {
  const { t } = useLocale()
  const safeTotalPages = Math.max(1, totalPages)

  function goToPage(rawPage: number) {
    if (!Number.isFinite(rawPage)) return
    const page = Math.min(safeTotalPages, Math.max(1, Math.trunc(rawPage)))
    onPageChange(page)
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-3 rounded-lg border border-outline bg-paper-soft p-3">
      <button
        onClick={() => goToPage(currentPage - 1)}
        disabled={currentPage === 1}
        className="min-h-9 rounded-md border border-outline bg-white px-4 text-sm font-medium text-text-secondary transition hover:bg-paper-soft hover:text-ink disabled:cursor-not-allowed disabled:opacity-45"
      >
        {t('pagination.prev')}
      </button>
      <div className="flex items-center gap-2 text-sm font-normal text-text-secondary">
        <span>{t('pagination.pageLabel')}</span>
        <input
          aria-label={t('pagination.pageInputAria')}
          type="number"
          min={1}
          max={safeTotalPages}
          value={currentPage}
          onChange={(event) => goToPage(Number(event.target.value))}
          className="h-9 w-16 rounded-md border border-outline bg-white px-2 text-center text-sm font-medium text-ink outline-none transition focus:border-outline-strong focus:shadow-[0_0_0_3px_rgba(24,24,27,0.08)]"
        />
        <span>{t('pagination.pageTotal', { total: safeTotalPages })}</span>
      </div>
      <button
        onClick={() => goToPage(currentPage + 1)}
        disabled={currentPage === safeTotalPages}
        className="min-h-9 rounded-md border border-outline bg-white px-4 text-sm font-medium text-text-secondary transition hover:bg-paper-soft hover:text-ink disabled:cursor-not-allowed disabled:opacity-45"
      >
        {t('pagination.next')}
      </button>
      <span className="text-xs font-normal text-text-muted">
        {t('pagination.summary', { total: totalItems, visible: visibleItems })}
      </span>
    </div>
  )
}
