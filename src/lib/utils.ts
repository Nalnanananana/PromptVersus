export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** 将值截断为整数后限制在 [min, max] 范围内 — 用于 API 路由的数值参数消毒。 */
export function clampInt(value: number, min: number, max: number): number {
  return clamp(Math.trunc(value), min, max)
}

export function formatCurrency(value: number): string {
  return `¥${value.toFixed(value >= 1 ? 2 : 4)}`
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('zh-CN').format(value)
}

export function formatPercent(value: number): string {
  return `${Math.round(value)}%`
}

export function nowIso(): string {
  return new Date().toISOString()
}
