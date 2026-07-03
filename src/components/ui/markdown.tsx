'use client'

import { memo } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'

/**
 * Markdown —— 统一的 Markdown 渲染组件。
 *
 * 目的：模型输出（评测总结、建议、目标答案、思考过程、优化演化）常含 Markdown
 * 语法（`###` 标题、列表、`**` 加粗、代码块、表格）。此前用纯文本渲染会把
 * `###` 这类标记裸露给用户。这里用 react-markdown + remark-gfm 统一渲染，
 * 组件映射到项目的 clay 语义样式，保证观感一致。
 *
 * 安全：react-markdown 默认不解析原始 HTML（未启用 rehype-raw），
 * 因此模型输出里的 <script> 等不会被执行，天然规避 XSS。
 */
export type MarkdownProps = {
  children: string
  /** 追加到根容器的类名，便于控制字号/间距。 */
  className?: string
}

// 组件映射独立为模块常量：每次渲染复用同一对象，避免重复创建。
const markdownComponents: Components = {
  h1: ({ children }) => <h1 className="mb-2 mt-3 text-base font-semibold text-ink first:mt-0">{children}</h1>,
  h2: ({ children }) => <h2 className="mb-2 mt-3 text-sm font-semibold text-ink first:mt-0">{children}</h2>,
  h3: ({ children }) => <h3 className="mb-1.5 mt-2.5 text-sm font-semibold text-text-secondary first:mt-0">{children}</h3>,
  h4: ({ children }) => <h4 className="mb-1.5 mt-2 text-xs font-semibold uppercase tracking-wide text-text-muted first:mt-0">{children}</h4>,
  p: ({ children }) => <p className="my-1.5 leading-6 first:mt-0 last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="my-1.5 list-disc space-y-1 pl-5">{children}</ul>,
  ol: ({ children }) => <ol className="my-1.5 list-decimal space-y-1 pl-5">{children}</ol>,
  li: ({ children }) => <li className="leading-6">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue underline underline-offset-2">
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-2 border-l-2 border-outline pl-3 text-text-muted">{children}</blockquote>
  ),
  code: ({ className, children }) => {
    // 块级代码带语言类（language-xxx）；行内代码无。据此区分样式。
    const isBlock = /language-/.test(className ?? '')
    if (isBlock) {
      return <code className={`${className ?? ''} font-mono text-[13px]`}>{children}</code>
    }
    return <code className="rounded bg-paper-soft px-1 py-0.5 font-mono text-[13px] text-ink">{children}</code>
  },
  pre: ({ children }) => (
    <pre className="my-2 overflow-x-auto rounded-lg border border-outline bg-paper-soft p-3 text-[13px] leading-relaxed">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="my-2 overflow-x-auto rounded-lg border border-outline">
      <table className="w-full border-collapse text-left text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="border-b border-outline bg-paper-soft text-text-secondary">{children}</thead>,
  th: ({ children }) => <th className="p-2 font-medium">{children}</th>,
  td: ({ children }) => <td className="border-t border-outline p-2 text-text-secondary">{children}</td>,
  hr: () => <hr className="my-3 border-outline" />,
}

function MarkdownImpl({ children, className }: MarkdownProps) {
  return (
    <div className={`text-sm text-text-secondary ${className ?? ''}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {children}
      </ReactMarkdown>
    </div>
  )
}

// memo：Markdown 渲染较重，父组件频繁重渲染时按 children/className 记忆。
export const Markdown = memo(MarkdownImpl)
