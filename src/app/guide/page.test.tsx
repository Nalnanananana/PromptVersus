import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import GuidePage from './page'
import { TestLocaleProvider } from '@/lib/i18n/locale-context'

describe('GuidePage', () => {
  it('renders the guide body in English when locale is English', () => {
    render(
      <TestLocaleProvider initial="en">
        <GuidePage />
      </TestLocaleProvider>,
    )

    expect(screen.getByRole('heading', { name: 'User Guide' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Quickstart' })).toBeInTheDocument()
    expect(screen.getByText(/Configure GPT, DeepSeek, Claude, Gemini/)).toBeInTheDocument()
    expect(screen.queryByText('快速开始')).not.toBeInTheDocument()
  })

  it('uses a documentation-style layout with table of contents and article content', () => {
    render(
      <TestLocaleProvider>
        <GuidePage />
      </TestLocaleProvider>,
    )

    expect(screen.getByTestId('guide-toc')).toBeInTheDocument()
    expect(screen.getByTestId('guide-article')).toBeInTheDocument()
  })

  it('documents repository recycle bin and import/export workflows', () => {
    render(
      <TestLocaleProvider initial="en">
        <GuidePage />
      </TestLocaleProvider>,
    )

    expect(screen.getAllByText(/Recycle Bin/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Restore/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Empty Trash/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Export JSON/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Import JSON/).length).toBeGreaterThan(0)
  })
})
