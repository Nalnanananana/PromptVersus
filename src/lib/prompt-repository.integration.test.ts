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
    expect(titles).toContain('文章重写工程化 Prompt')
    expect(titles).toContain('代码审查根因 Prompt')
  })

  it('includes high-quality prompt engineering templates', () => {
    const templates = getPromptTemplates()
    expect(templates.length).toBeGreaterThanOrEqual(6)

    const initialTitles = new Set(initial.prompts.map((p) => p.title))
    for (const tpl of templates) {
      expect(initialTitles.has(tpl.title)).toBe(true)
      // 模板必须有可直接使用的内容
      expect(tpl.content.length).toBeGreaterThan(100)
      expect(tpl.content).toContain('你是')
    }
  })

  it('uses taxonomy-based categories covering the 12 primary domains', () => {
    const names = initial.categories.map((c) => c.name)
    for (const domain of [
      '内容生产与写作',
      '学术科研',
      '编程与软件工程',
      '视觉与多媒体生成',
      '商业、营销与增长',
      '产品、设计与应用生成',
      '办公效率与知识管理',
      '教育学习与培训',
      '翻译与语言服务',
      '专业咨询与个人事务',
      'Prompt 工程与 Agent',
      '未分类/待复核',
    ]) {
      expect(names).toContain(domain)
    }
  })

  it('keeps original writing/code-review categories under new taxonomy names', () => {
    // 工程示例仍可用旧分类名引用
    const writing = initial.categories.find((c) => c.name === '内容生产与写作')
    const code = initial.categories.find((c) => c.name === '编程与软件工程')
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
    expect(names).toContain('通用高可靠 Prompt 模板')
  })

  it('includes domain templates for writing, academic, code, multimodal, high-risk', () => {
    const templates = getPromptTemplates()
    const names = templates.map((t) => t.title)
    expect(names).toContain('写作/改写规格模板')
    expect(names).toContain('学术研究与文献阅读模板')
    expect(names).toContain('代码审查与根因定位模板')
    expect(names).toContain('多模态图像/视频规格模板')
    expect(names).toContain('高风险任务安全边界模板')
  })
})