import { PlayCircle } from '@/components/icons/phosphor-client'
import { AppShell } from '@/components/layout/app-shell'
import { PageHeading } from '@/components/layout/page-heading'
import { EvaluationWorkbench } from '@/components/workbench/evaluation-workbench'

export default async function RunsPage({ searchParams }: { searchParams: Promise<{ promptId?: string; importPromptId?: string; importQuestionId?: string }> }) {
  const params = await searchParams
  return (
    <AppShell active="workbench">
      <PageHeading
        titleKey="page.runsTitle"
        subtitleKey="page.runsSubtitle"
        variant="section"
        icon={
          <span className="flex h-9 w-9 items-center justify-center rounded-md border border-outline bg-paper-soft text-text-secondary">
            <PlayCircle size={22} weight="duotone" />
          </span>
        }
      />
      <EvaluationWorkbench initialPromptId={params.promptId} importPromptId={params.importPromptId} importQuestionId={params.importQuestionId} />
    </AppShell>
  )
}