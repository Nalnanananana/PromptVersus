import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { WorkbenchResults } from './workbench-results'
import { TestLocaleProvider } from '@/lib/i18n/locale-context'
import type { EvaluateAnswerResponse } from '@/lib/evaluation/answer-evaluation-contract'

function makeResponse(targetAnswer = '短答案'): EvaluateAnswerResponse {
  return {
    runId: 'run-1234567890',
    promptTitle: '测试 Prompt',
    questionTitle: '测试题目',
    targetAnswer,
    createdAt: '2026-07-03T00:00:00.000Z',
    judgeResult: {
      totalScore: 82,
      level: 'Good',
      dimensions: [
        { name: '准确性', score: 80, reason: '回答基本准确。' },
      ],
      summary: '整体表现良好。',
      suggestions: ['补充更多细节。'],
    },
    usage: {
      targetInputTokens: 100,
      targetOutputTokens: 200,
      judgeInputTokens: 150,
      judgeOutputTokens: 300,
      totalLatencyMs: 1200,
    },
  }
}

describe('WorkbenchResults', () => {
  it('makes only the target answer block scrollable, keeping the panel and AI evaluation natural', () => {
    render(
      <TestLocaleProvider>
        <WorkbenchResults response={makeResponse('长答案\n'.repeat(300))} />
      </TestLocaleProvider>,
    )

    const panel = screen.getByTestId('workbench-results')
    expect(panel).not.toHaveClass('overflow-y-auto')

    const targetAnswerBlock = screen.getByTestId('target-answer-block')
    expect(targetAnswerBlock).toHaveClass('max-h-72')
    expect(targetAnswerBlock).toHaveClass('overflow-y-auto')
    expect(targetAnswerBlock).toHaveClass('overscroll-contain')
    // 滚动发生在内层，描边圆角的外层不应承担滚动，避免滚动条压圆角导致边线发白/不圆润
    expect(targetAnswerBlock).not.toHaveClass('clay-input')
  })
})