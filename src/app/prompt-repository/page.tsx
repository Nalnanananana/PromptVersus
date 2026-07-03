import { AppShell } from '@/components/layout/app-shell'
import { PromptRepositoryBoard } from '@/components/prompt-repository/prompt-repository-board'

export default function PromptRepositoryPage() {
  return (
    <AppShell active="prompt-repository">
      <PromptRepositoryBoard />
    </AppShell>
  )
}
