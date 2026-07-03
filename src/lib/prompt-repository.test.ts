import { describe, expect, it } from 'vitest'
import { ALL_PROMPT_CATEGORY_ID, deleteCategoryFromRepository, deletePromptFromRepository, type PromptRepositoryState } from './prompt-repository'

const repository: PromptRepositoryState = {
  categories: [
    { id: 'writing', name: '写作' },
    { id: 'code-review', name: '代码审查' },
  ],
  prompts: [
    { id: 'rewrite', categoryId: 'writing', title: '文章改写', content: '改写正文' },
    { id: 'review', categoryId: 'code-review', title: '代码审查', content: '审查正文' },
    { id: 'root-cause', categoryId: 'code-review', title: '根因分析', content: '根因正文' },
  ],
}

describe('prompt repository deletion helpers', () => {
  it('removes a prompt by id without touching other prompts or categories', () => {
    const next = deletePromptFromRepository(repository, 'review')

    expect(next.categories).toEqual(repository.categories)
    expect(next.prompts).toEqual([
      { id: 'rewrite', categoryId: 'writing', title: '文章改写', content: '改写正文' },
      { id: 'root-cause', categoryId: 'code-review', title: '根因分析', content: '根因正文' },
    ])
  })

  it('removes a category and every prompt assigned to that category', () => {
    const next = deleteCategoryFromRepository(repository, 'code-review')

    expect(next.categories).toEqual([{ id: 'writing', name: '写作' }])
    expect(next.prompts).toEqual([{ id: 'rewrite', categoryId: 'writing', title: '文章改写', content: '改写正文' }])
  })

  it('does not delete anything when the all category sentinel is passed', () => {
    const next = deleteCategoryFromRepository(repository, ALL_PROMPT_CATEGORY_ID)

    expect(next).toBe(repository)
  })
})
