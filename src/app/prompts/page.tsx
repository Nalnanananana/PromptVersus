import { AppShell } from '@/components/layout/app-shell'
import { QuestionRepositoryBoard } from '@/components/question-repository/question-repository-board'

export default function PromptsPage() {
  return (
    <AppShell active="prompts">
      <QuestionRepositoryBoard />
    </AppShell>
  )
}
