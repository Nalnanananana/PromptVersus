import { describe, expect, it } from 'vitest'
import { aggregateStability, type StabilityStats } from './stability-stats'

describe('aggregateStability', () => {
  it('returns empty stats for zero runs', () => {
    const stats = aggregateStability([])
    expect(stats.runCount).toBe(0)
    expect(stats.averageScore).toBeNull()
    expect(stats.minScore).toBeNull()
    expect(stats.maxScore).toBeNull()
    expect(stats.spread).toBeNull()
    expect(stats.stabilityLabel).toBe('unknown')
  })

  it('aggregates a single run as stable', () => {
    const stats = aggregateStability([{ totalScore: 80 }])
    expect(stats.runCount).toBe(1)
    expect(stats.averageScore).toBe(80)
    expect(stats.minScore).toBe(80)
    expect(stats.maxScore).toBe(80)
    expect(stats.spread).toBe(0)
    expect(stats.stabilityLabel).toBe('stable')
  })

  it('computes average, min, max, and spread for multiple runs', () => {
    const stats = aggregateStability([
      { totalScore: 90 },
      { totalScore: 60 },
      { totalScore: 75 },
    ])
    expect(stats.runCount).toBe(3)
    expect(stats.averageScore).toBe(75) // (90+60+75)/3 = 75
    expect(stats.minScore).toBe(60)
    expect(stats.maxScore).toBe(90)
    expect(stats.spread).toBe(30) // 90-60
  })

  it('labels as stable when spread <= 5', () => {
    const stats = aggregateStability([
      { totalScore: 80 },
      { totalScore: 82 },
      { totalScore: 81 },
    ])
    expect(stats.spread).toBe(2)
    expect(stats.stabilityLabel).toBe('stable')
  })

  it('labels as unstable when spread > 10', () => {
    const stats = aggregateStability([
      { totalScore: 90 },
      { totalScore: 60 },
    ])
    expect(stats.spread).toBe(30)
    expect(stats.stabilityLabel).toBe('unstable')
  })

  it('labels as variable when spread is between 6 and 10', () => {
    const stats = aggregateStability([
      { totalScore: 80 },
      { totalScore: 87 },
    ])
    expect(stats.spread).toBe(7)
    expect(stats.stabilityLabel).toBe('variable')
  })
})