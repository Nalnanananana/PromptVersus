import { describe, expect, it } from 'vitest'
import {
  createInitialPromptRepositoryState,
  type PromptRepositoryState,
} from './prompt-repository'
import { getPromptTemplates } from './prompt-templates'

describe('createInitialPromptRepositoryState after AiShort integration', () => {
  const initial: PromptRepositoryState = createInitialPromptRepositoryState()

  it('includes the original engineering sample prompts', () => {
    const titles = initial.prompts.map((p) => p.title)
    expect(titles).toContain('Article Rewrite — Engineered Prompt')
    expect(titles).toContain('Code Review — Root-Cause Prompt')
  })

  it('includes high-quality prompt engineering templates', () => {
    const templates = getPromptTemplates()
    expect(templates.length).toBeGreaterThanOrEqual(6)

    const initialTitles = new Set(initial.prompts.map((p) => p.title))
    for (const tpl of templates) {
      expect(initialTitles.has(tpl.title)).toBe(true)
      // 模板必须有可直接使用的内容
      expect(tpl.content.length).toBeGreaterThan(100)
      expect(tpl.content).toContain('You are')
    }
  })

  it('uses taxonomy-based categories covering the 12 primary domains', () => {
    const names = initial.categories.map((c) => c.name)
    for (const domain of [
      'Content & Writing',
      'Academic & Research',
      'Coding & Software Engineering',
      'Visual & Multimedia',
      'Business, Marketing & Growth',
      'Product, Design & App Building',
      'Office & Knowledge Management',
      'Education & Training',
      'Translation & Language',
      'Consulting & Personal',
      'Prompt Engineering & Agents',
      'Uncategorized / Review',
    ]) {
      expect(names).toContain(domain)
    }
  })

  it('keeps original writing/code-review categories under new taxonomy names', () => {
    // 工程示例仍可用新分类名引用
    const writing = initial.categories.find((c) => c.name === 'Content & Writing')
    const code = initial.categories.find((c) => c.name === 'Coding & Software Engineering')
    expect(writing).toBeDefined()
    expect(code).toBeDefined()
  })
})

describe('getPromptTemplates returns usable templates', () => {
  it('each template has id, categoryId, title, content', () => {
    const templates = getPromptTemplates()
    for (const tpl of templates) {
      expect(typeof tpl.id).toBe('string')
      expect(typeof tpl.categoryId).toBe('string')
      expect(typeof tpl.title).toBe('string')
      expect(typeof tpl.content).toBe('string')
    }
  })

  it('includes the universal high-reliability prompt template', () => {
    const templates = getPromptTemplates()
    const names = templates.map((t) => t.title)
    expect(names).toContain('Universal High-Reliability Prompt')
  })

  it('includes domain templates for writing, academic, code, multimodal, high-risk', () => {
    const templates = getPromptTemplates()
    const names = templates.map((t) => t.title)
    expect(names).toContain('Writing / Rewrite Spec')
    expect(names).toContain('Academic Research & Literature Reading')
    expect(names).toContain('Code Review & Root-Cause Analysis')
    expect(names).toContain('Multimodal Image / Video Spec')
    expect(names).toContain('High-Risk Task Safety Boundary')
  })
})