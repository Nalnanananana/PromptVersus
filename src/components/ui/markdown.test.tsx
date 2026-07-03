import '@testing-library/jest-dom/vitest'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Markdown } from './markdown'

describe('Markdown', () => {
  it('renders headings as elements, not raw ### text', () => {
    const { container } = render(<Markdown># 根因分析</Markdown>)
    const heading = container.querySelector('h1')
    expect(heading?.textContent).toBe('根因分析')
    // 原始标记不应出现在文本里
    expect(container.textContent).not.toContain('#')
  })

  it('renders unordered lists', () => {
    const { container } = render(<Markdown>{'- 项一\n- 项二'}</Markdown>)
    const items = container.querySelectorAll('li')
    expect(items).toHaveLength(2)
    expect(items[0].textContent).toBe('项一')
  })

  it('renders bold text without leaking ** markers', () => {
    const { container } = render(<Markdown>{'这是 **重点** 内容'}</Markdown>)
    expect(container.querySelector('strong')?.textContent).toBe('重点')
    expect(container.textContent).not.toContain('**')
  })

  it('does not execute raw HTML (XSS safe by default)', () => {
    const { container } = render(<Markdown>{'<script>alert(1)</script> 正文'}</Markdown>)
    expect(container.querySelector('script')).toBeNull()
  })

  it('renders GFM tables via remark-gfm', () => {
    const table = '| 维度 | 分数 |\n| --- | --- |\n| 准确性 | 8 |'
    render(<Markdown>{table}</Markdown>)
    expect(screen.getByText('维度')).toBeInTheDocument()
    expect(screen.getByText('准确性')).toBeInTheDocument()
  })
})
