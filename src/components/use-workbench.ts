'use client'

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { promptVersions } from '@/lib/data/prompt-data'
import type { EvaluateAnswerRequest, EvaluateAnswerResponse } from '@/lib/evaluation/answer-evaluation-contract'
import { standardQuestions } from '@/lib/evaluation/standard-questions'
import { findPromptImport } from '@/lib/prompt-repository'
import { findQuestionImport } from '@/lib/question-repository'
import { readJsonFromStorage, readJsonArrayFromStorage, writeJsonToStorage } from '@/lib/storage/safe-local-storage'
import { writeCappedList } from '@/lib/storage/capped-storage'
import { useLocale } from '@/lib/i18n/locale-context'
import type { TranslationKey } from '@/lib/i18n/translations'
import {
  ANSWER_HISTORY_STORAGE_KEY,
  DEFAULT_EVALUATION_PROMPT,
  MAX_HISTORY_ENTRIES,
  WORKBENCH_EVALUATION_PROMPT_STORAGE_KEY,
  WORKBENCH_JUDGE_PROVIDER_STORAGE_KEY,
  WORKBENCH_PROMPT_STORAGE_KEY,
  WORKBENCH_QUESTION_STORAGE_KEY,
  WORKBENCH_TARGET_PROVIDER_STORAGE_KEY,
  buildProviderConfig,
  isAnswerHistoryEntry,
  isProviderForm,
  isWorkbenchPrompt,
  isWorkbenchQuestion,
  normalizeProviderForm,
  providerLabel,
  providerStandards,
  type AnswerHistoryEntry,
  type ProviderForm,
  type ProviderStandard,
  type RealProviderKind,
  type WorkbenchPrompt,
  type WorkbenchQuestion,
} from './workbench/workbench-types'
import {
  clearFinished as clearFinishedTask,
  getSnapshot as getTaskSnapshot,
  startEvaluation as startTaskEvaluation,
  subscribe as subscribeTask,
} from './workbench/evaluation-task-store'

// ---------------------------------------------------------------------------
// Re-exports — 让现有消费者无需改 import 路径
// ---------------------------------------------------------------------------

export {
  providerStandards,
  DEFAULT_EVALUATION_PROMPT,
  MAX_HISTORY_ENTRIES,
  type AnswerHistoryEntry,
  type ProviderForm,
  type ProviderStandard,
  type RealProviderKind,
  type WorkbenchPrompt,
  type WorkbenchQuestion,
}

// ---------------------------------------------------------------------------
// Hook types
// ---------------------------------------------------------------------------

export type UseWorkbenchProps = {
  initialPromptId?: string
  importPromptId?: string
  importQuestionId?: string
}

export type UseWorkbenchReturn = {
  // state
  promptId: string
  promptName: string
  promptContent: string
  questionId: string
  questionTitle: string
  questionContent: string
  targetProvider: ProviderForm
  judgeProvider: ProviderForm
  evaluationPrompt: string
  response: EvaluateAnswerResponse | null
  runHistory: AnswerHistoryEntry[]
  error: string
  running: boolean
  missingFields: string[]
  invalidUrlFields: string[]
  cannotRun: boolean
  // actions
  updatePromptName: (name: string) => void
  updatePromptContent: (content: string) => void
  updateQuestionTitle: (title: string) => void
  updateQuestionContent: (content: string) => void
  setTargetProvider: (form: ProviderForm) => void
  setJudgeProvider: (form: ProviderForm) => void
  setEvaluationPrompt: (prompt: string) => void
  updateEvaluationPrompt: (prompt: string) => void
  updateTargetProvider: (form: ProviderForm) => void
  updateJudgeProvider: (form: ProviderForm) => void
  runEvaluation: () => void
}

// ---------------------------------------------------------------------------
// Helpers — init data
// ---------------------------------------------------------------------------

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function emptyProviderForm(kind: RealProviderKind): ProviderForm {
  return { kind, model: '', baseUrl: '', apiKey: '' }
}

/** 读取存储的 provider 表单：不存在时给空表单，存在时规范化字段。 */
function normalizeStoredProvider(stored: ProviderForm | null): ProviderForm {
  return stored ? normalizeProviderForm(stored) : emptyProviderForm('openai')
}

function fallbackPrompt(promptId?: string): WorkbenchPrompt {
  const prompt =
    promptVersions.find((item) => item.id === promptId) ?? promptVersions[1]
  return { id: prompt.id, name: prompt.name, content: prompt.content }
}

function importedPrompt(importPromptId?: string): WorkbenchPrompt | null {
  const prompt = findPromptImport(importPromptId)
  if (!prompt) return null
  return { id: prompt.id, name: prompt.title, content: prompt.content }
}

function resolvePrompt(
  promptId?: string,
  importPromptId?: string,
): WorkbenchPrompt {
  return (
    importedPrompt(importPromptId) ??
    readJsonFromStorage(WORKBENCH_PROMPT_STORAGE_KEY, isWorkbenchPrompt) ??
    fallbackPrompt(promptId)
  )
}

function fallbackQuestion(): WorkbenchQuestion {
  const question = standardQuestions[0]
  return {
    id: question.id,
    title: question.title,
    content: question.content,
  }
}

function importedQuestion(
  importQuestionId?: string,
): WorkbenchQuestion | null {
  const question = findQuestionImport(importQuestionId)
  if (!question) return null
  return {
    id: question.id,
    title: question.title,
    content: question.content,
  }
}

function resolveQuestion(
  importQuestionId?: string,
): WorkbenchQuestion {
  const savedQuestion = readJsonFromStorage(WORKBENCH_QUESTION_STORAGE_KEY, isWorkbenchQuestion)
  if (!importQuestionId) return savedQuestion ?? fallbackQuestion()
  if (savedQuestion?.id === importQuestionId) return savedQuestion
  return importedQuestion(importQuestionId) ?? savedQuestion ?? fallbackQuestion()
}

// ---------------------------------------------------------------------------
// Helpers — answer history
// ---------------------------------------------------------------------------

function readAnswerHistory(): AnswerHistoryEntry[] {
  return readJsonArrayFromStorage(ANSWER_HISTORY_STORAGE_KEY, isAnswerHistoryEntry)
}

function saveAnswerHistory(history: AnswerHistoryEntry[]) {
  // 经 capped-storage 落盘：容量截断 + 配额超限时丢最旧重试，避免直写静默失败。
  writeCappedList(ANSWER_HISTORY_STORAGE_KEY, history, MAX_HISTORY_ENTRIES)
}

// provider 配置构造与展示标签统一在 workbench-types（buildProviderConfig / providerLabel），
// 此处直接复用，避免与 evaluation-workbench 各存一份实现。

// ---------------------------------------------------------------------------
// Helpers — validation
// ---------------------------------------------------------------------------

function collectMissingFields(
  label: (key: TranslationKey) => string,
  promptName: string,
  promptContent: string,
  questionTitle: string,
  questionContent: string,
  evaluationPrompt: string,
  target: ProviderForm,
  judge: ProviderForm,
): string[] {
  const fields: Array<[string, string]> = [
    [label('missing.promptTitle'), promptName],
    [label('missing.promptContent'), promptContent],
    [label('missing.questionTitle'), questionTitle],
    [label('missing.questionContent'), questionContent],
    [label('missing.targetModelId'), target.model],
    [label('missing.targetBaseUrl'), target.baseUrl],
    [label('missing.targetApiKey'), target.apiKey],
    [label('missing.judgeModelId'), judge.model],
    [label('missing.judgeBaseUrl'), judge.baseUrl],
    [label('missing.judgeApiKey'), judge.apiKey],
    [label('missing.evalPrompt'), evaluationPrompt],
  ]
  return fields.filter(([, value]) => !value.trim()).map(([label]) => label)
}

function isInvalidUrl(value: string): boolean {
  return Boolean(value.trim()) && !/^https?:\/\//i.test(value.trim())
}

function shouldShowProviderTroubleshooting(error: string): boolean {
  const normalized = error.toLowerCase()
  return (
    normalized.includes('没有返回合法 json') ||
    normalized.includes('api 调用超时') ||
    normalized.includes('timeout') ||
    normalized.includes('timed out') ||
    normalized.includes('failed to fetch')
  )
}

function localizeRunError(error: string, label: (key: TranslationKey) => string): string {
  if (!error) return ''
  return shouldShowProviderTroubleshooting(error)
    ? label('run.providerTroubleshooting')
    : error
}

function buildHistoryEntry(
  result: EvaluateAnswerResponse,
  target: ProviderForm,
  judge: ProviderForm,
  prevHistory: AnswerHistoryEntry[],
): AnswerHistoryEntry[] {
  const currentEntry: AnswerHistoryEntry = {
    id: result.runId,
    createdAt: result.createdAt,
    promptTitle: result.promptTitle,
    questionTitle: result.questionTitle,
    targetModel: `${providerLabel(target.kind)} · ${target.model.trim()}`,
    judgeModel: `${providerLabel(judge.kind)} · ${judge.model.trim()}`,
    totalScore: result.judgeResult.totalScore,
    level: result.judgeResult.level,
    targetAnswer: result.targetAnswer,
    targetReasoning: result.targetReasoning,
    judgeResult: result.judgeResult,
  }
  return [currentEntry, ...prevHistory.filter((item) => item.id !== result.runId)]
    .slice(0, MAX_HISTORY_ENTRIES)
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useWorkbench({
  initialPromptId,
  importPromptId,
  importQuestionId,
}: UseWorkbenchProps): UseWorkbenchReturn {
  const { t } = useLocale()
  const initialPrompt = fallbackPrompt(initialPromptId)
  const initialQuestion = fallbackQuestion()
  const didResolvePromptRef = useRef(false)
  const didResolveQuestionRef = useRef(false)

  const [promptId, setPromptId] = useState(initialPrompt.id)
  const [promptName, setPromptName] = useState(initialPrompt.name)
  const [promptContent, setPromptContent] = useState(initialPrompt.content)
  const [questionId, setQuestionId] = useState(initialQuestion.id)
  const [questionTitle, setQuestionTitle] = useState(initialQuestion.title)
  const [questionContent, setQuestionContent] = useState(initialQuestion.content)
  const [targetProvider, setTargetProvider] = useState<ProviderForm>(emptyProviderForm('openai'))
  const [judgeProvider, setJudgeProvider] = useState<ProviderForm>(emptyProviderForm('openai'))
  const [evaluationPrompt, setEvaluationPrompt] = useState(DEFAULT_EVALUATION_PROMPT)
  const [runHistory, setRunHistory] = useState<AnswerHistoryEntry[]>([])

  // 评测任务状态来自模块级 store，与组件生命周期解耦：切换路由卸载组件后，
  // in-flight fetch 继续在 store 里跑，重挂时 useSyncExternalStore 立即拿到最新状态。
  const taskSnapshot = useSyncExternalStore(subscribeTask, getTaskSnapshot, getTaskSnapshot)
  const response = taskSnapshot.response
  const error = taskSnapshot.status === 'error'
    ? localizeRunError(taskSnapshot.error, t)
    : ''
  const running = taskSnapshot.status === 'running'

  useEffect(() => {
    setRunHistory(readAnswerHistory())
  }, [])

  // 当 store 写入 success 时，把结果落盘到历史。依赖 taskSnapshot.response，
  // 只在 response 从 null 变成新结果时触发。
  useEffect(() => {
    if (!response) return
    const latestHistory = readAnswerHistory()
    if (latestHistory.some((item) => item.id === response.runId)) {
      setRunHistory(latestHistory)
      return
    }
    const nextHistory = buildHistoryEntry(response, targetProvider, judgeProvider, latestHistory)
    saveAnswerHistory(nextHistory)
    setRunHistory(nextHistory)
  }, [response, targetProvider, judgeProvider])

  useEffect(() => {
    // 本地模型配置只在挂载后读取，避免 SSR 与客户端首屏因 localStorage 不同而 hydration mismatch。
    setTargetProvider(
      normalizeStoredProvider(readJsonFromStorage(WORKBENCH_TARGET_PROVIDER_STORAGE_KEY, isProviderForm)),
    )
    setJudgeProvider(
      normalizeStoredProvider(readJsonFromStorage(WORKBENCH_JUDGE_PROVIDER_STORAGE_KEY, isProviderForm)),
    )
    setEvaluationPrompt(
      readJsonFromStorage(WORKBENCH_EVALUATION_PROMPT_STORAGE_KEY, isString) ?? DEFAULT_EVALUATION_PROMPT,
    )
  }, [])

  useEffect(() => {
    const prompt = resolvePrompt(initialPromptId, importPromptId)
    setPromptId(prompt.id)
    setPromptName(prompt.name)
    setPromptContent(prompt.content)
    writeJsonToStorage(WORKBENCH_PROMPT_STORAGE_KEY, prompt)
    if (didResolvePromptRef.current) clearFinishedTask()
    didResolvePromptRef.current = true
  }, [initialPromptId, importPromptId])

  useEffect(() => {
    const question = resolveQuestion(importQuestionId)
    setQuestionId(question.id)
    setQuestionTitle(question.title)
    setQuestionContent(question.content)
    writeJsonToStorage(WORKBENCH_QUESTION_STORAGE_KEY, question)
    if (didResolveQuestionRef.current) clearFinishedTask()
    didResolveQuestionRef.current = true
  }, [importQuestionId])

  const currentQuestion = useMemo(
    () => ({
      id: questionId,
      title: questionTitle.trim(),
      content: questionContent.trim(),
    }),
    [questionContent, questionId, questionTitle],
  )

  const missingFields = useMemo(
    () =>
      collectMissingFields(
        t,
        promptName,
        promptContent,
        questionTitle,
        questionContent,
        evaluationPrompt,
        targetProvider,
        judgeProvider,
      ),
    [
      t,
      evaluationPrompt,
      judgeProvider,
      promptContent,
      promptName,
      questionContent,
      questionTitle,
      targetProvider,
    ],
  )

  const invalidUrlFields = [
    isInvalidUrl(targetProvider.baseUrl)
      ? t('invalid.targetBaseUrl')
      : '',
    isInvalidUrl(judgeProvider.baseUrl)
      ? t('invalid.judgeBaseUrl')
      : '',
  ].filter(Boolean)

  const cannotRun =
    running || missingFields.length > 0 || invalidUrlFields.length > 0

  function updatePromptName(name: string) {
    setPromptName(name)
    writeJsonToStorage(WORKBENCH_PROMPT_STORAGE_KEY, { id: promptId, name, content: promptContent })
  }

  function updatePromptContent(content: string) {
    setPromptContent(content)
    writeJsonToStorage(WORKBENCH_PROMPT_STORAGE_KEY, { id: promptId, name: promptName, content })
  }

  function updateQuestionTitle(title: string) {
    setQuestionTitle(title)
    writeJsonToStorage(WORKBENCH_QUESTION_STORAGE_KEY, {
      id: questionId,
      title,
      content: questionContent,
    })
  }

  function updateQuestionContent(content: string) {
    setQuestionContent(content)
    writeJsonToStorage(WORKBENCH_QUESTION_STORAGE_KEY, {
      id: questionId,
      title: questionTitle,
      content,
    })
  }

  function updateEvaluationPrompt(prompt: string) {
    setEvaluationPrompt(prompt)
    writeJsonToStorage(WORKBENCH_EVALUATION_PROMPT_STORAGE_KEY, prompt)
  }

  function updateTargetProvider(form: ProviderForm) {
    setTargetProvider(form)
    writeJsonToStorage(WORKBENCH_TARGET_PROVIDER_STORAGE_KEY, form)
  }

  function updateJudgeProvider(form: ProviderForm) {
    setJudgeProvider(form)
    writeJsonToStorage(WORKBENCH_JUDGE_PROVIDER_STORAGE_KEY, form)
  }

  function runEvaluation() {
    if (cannotRun) return
    const request: EvaluateAnswerRequest = {
      prompt: {
        id: promptId,
        title: promptName.trim(),
        content: promptContent.trim(),
      },
      question: currentQuestion,
      targetProvider: buildProviderConfig('target-model', targetProvider),
      judgeProvider: buildProviderConfig('judge-model', judgeProvider),
      evaluationPrompt: evaluationPrompt.trim(),
    }
    // 任务交给模块级 store 持有：组件卸载也不中断 fetch，重挂时状态由 useSyncExternalStore 恢复。
    startTaskEvaluation(request, {
      failureMessage: t('run.evalFailed'),
      onSuccess: (result) => {
        saveAnswerHistory(buildHistoryEntry(result, targetProvider, judgeProvider, readAnswerHistory()))
      },
    })
  }

  return {
    // state
    promptId,
    promptName,
    promptContent,
    questionId,
    questionTitle,
    questionContent,
    targetProvider,
    judgeProvider,
    evaluationPrompt,
    response,
    runHistory,
    error,
    running,
    missingFields,
    invalidUrlFields,
    cannotRun,
    // actions
    updatePromptName,
    updatePromptContent,
    updateQuestionTitle,
    updateQuestionContent,
    setTargetProvider,
    setJudgeProvider,
    setEvaluationPrompt,
    updateEvaluationPrompt,
    updateTargetProvider,
    updateJudgeProvider,
    runEvaluation,
  }
}