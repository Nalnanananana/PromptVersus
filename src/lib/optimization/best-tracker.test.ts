import { describe, expect, it } from 'vitest'
import { createBestTracker } from './best-tracker'

describe('createBestTracker', () => {
  it('tracks the best score and round correctly', () => {
    const tracker = createBestTracker()

    tracker.record(1, 65, 'prompt-v1')
    expect(tracker.best()).toEqual({ round: 1, score: 65, prompt: 'prompt-v1' })

    tracker.record(2, 72, 'prompt-v2')
    expect(tracker.best()).toEqual({ round: 2, score: 72, prompt: 'prompt-v2' })

    // 第三轮分数下降，best 不变
    tracker.record(3, 68, 'prompt-v3')
    expect(tracker.best()).toEqual({ round: 2, score: 72, prompt: 'prompt-v2' })
  })

  it('updates best on equal score (later round wins)', () => {
    const tracker = createBestTracker()
    tracker.record(1, 80, 'p1')
    tracker.record(2, 80, 'p2')
    // 同分时取后者（更新的 prompt 版本可能在其他维度更好）
    expect(tracker.best()).toEqual({ round: 2, score: 80, prompt: 'p2' })
  })

  it('returns null best when no rounds recorded', () => {
    const tracker = createBestTracker()
    expect(tracker.best()).toBeNull()
  })
})
