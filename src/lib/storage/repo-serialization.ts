/**
 * 仓库导出序列化函数 — 将 Prompt 仓库 / 标准题库的状态转换为 JSON 或 TXT 文本。
 *
 * 纯函数，无副作用，可独立测试。
 * 被 board 组件的导出按钮调用，配合 downloadFile 触发浏览器下载。
 */

import type {
  PromptRepositoryPrompt,
  PromptRepositoryState,
} from '@/lib/prompt-repository'
import type {
  QuestionRepositoryQuestion,
  QuestionRepositoryState,
} from '@/lib/question-repository'

/* ---- 时间戳格式化 ---- */

function formatTimestamp(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

/* ---- Prompt 仓库 ---- */

/**
 * 将 Prompt 仓库状态序列化为 JSON 字符串（2 空格缩进，UTF-8）。
 */
export function promptsToJsonText(state: PromptRepositoryState): string {
  return JSON.stringify(state, null, 2)
}

/**
 * 将 Prompt 仓库状态序列化为人类可读的 TXT 文本。
 * 按分类分组，每个条目显示标题和正文。
 */
export function promptsToPlainText(state: PromptRepositoryState): string {
  const lines: string[] = [
    '# Prompt 仓库导出',
    `导出时间：${formatTimestamp()}`,
    `条目数：${state.prompts.length}`,
    '',
  ]

  for (const category of state.categories) {
    const promptsInCategory = state.prompts.filter((p) => p.categoryId === category.id)
    if (promptsInCategory.length === 0) continue

    lines.push(`====== 分类：${category.name} ======`)
    lines.push('')

    promptsInCategory.forEach((prompt, i) => {
      lines.push(`[${i + 1}] ${prompt.title}`)
      lines.push('─'.repeat(30))
      lines.push(prompt.content)
      lines.push('─'.repeat(30))
      lines.push('')
    })
  }

  return lines.join('\n')
}

/* ---- 标准题库 ---- */

/**
 * 将标准题库状态序列化为 JSON 字符串（2 空格缩进，UTF-8）。
 */
export function questionsToJsonText(state: QuestionRepositoryState): string {
  return JSON.stringify(state, null, 2)
}

/**
 * 将标准题库状态序列化为人类可读的 TXT 文本。
 * 按分类分组，每个条目显示标题、正文和评分关注点。
 */
export function questionsToPlainText(state: QuestionRepositoryState): string {
  const lines: string[] = [
    '# 标准题库导出',
    `导出时间：${formatTimestamp()}`,
    `条目数：${state.questions.length}`,
    '',
  ]

  for (const category of state.categories) {
    const questionsInCategory = state.questions.filter((q) => q.categoryId === category.id)
    if (questionsInCategory.length === 0) continue

    lines.push(`====== 分类：${category.name} ======`)
    lines.push('')

    questionsInCategory.forEach((question, i) => {
      lines.push(`[${i + 1}] ${question.title}`)
      lines.push('─'.repeat(30))
      lines.push(question.content)
      lines.push('─'.repeat(30))
      lines.push('')
    })
  }

  return lines.join('\n')
}

/* ---- 导入校验 ---- */

/**
 * 校验并提取 Prompt 仓库状态（用于 JSON 导入）。
 * 返回 null 表示格式不合法。
 */
export function parsePromptRepositoryState(raw: unknown): PromptRepositoryState | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  if (!Array.isArray(obj.prompts)) return null

  // 复用 lib 层的 guard 逻辑通过结构检查
  // 这里做轻量校验：prompts 数组每项必须有 id/title/content
  const prompts = obj.prompts.filter(isPromptShape) as PromptRepositoryPrompt[]
  if (prompts.length === 0) return null

  const categories = Array.isArray(obj.categories)
    ? (obj.categories.filter(isCategoryShape) as PromptRepositoryState['categories'])
    : []

  return { categories, prompts }
}

/**
 * 校验并提取标准题库状态（用于 JSON 导入）。
 * 返回 null 表示格式不合法。
 */
export function parseQuestionRepositoryState(raw: unknown): QuestionRepositoryState | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  if (!Array.isArray(obj.questions)) return null

  const questions = obj.questions.filter(isQuestionShape) as QuestionRepositoryQuestion[]
  if (questions.length === 0) return null

  const categories = Array.isArray(obj.categories)
    ? (obj.categories.filter(isCategoryShape) as QuestionRepositoryState['categories'])
    : []

  return { categories, questions }
}

/* ---- 内部 shape guard ---- */

function isCategoryShape(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return typeof v.id === 'string' && typeof v.name === 'string'
}

function isPromptShape(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    typeof v.id === 'string' &&
    typeof v.categoryId === 'string' &&
    typeof v.title === 'string' &&
    typeof v.content === 'string'
  )
}

function isQuestionShape(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    typeof v.id === 'string' &&
    typeof v.categoryId === 'string' &&
    typeof v.title === 'string' &&
    typeof v.content === 'string'
  )
}
