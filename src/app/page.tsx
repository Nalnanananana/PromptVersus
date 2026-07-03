import { AppShell } from '@/components/layout/app-shell'
import { PageHeading } from '@/components/layout/page-heading'
import { EvaluationWorkbench } from '@/components/workbench/evaluation-workbench'

export default async function WorkbenchHomePage({ searchParams }: { searchParams: Promise<{ promptId?: string; importPromptId?: string; importQuestionId?: string }> }) {
  const params = await searchParams
  return (
    <AppShell active="workbench">
      <PageHeading titleKey="page.workbenchTitle" subtitleKey="page.workbenchSubtitle" />
      <EvaluationWorkbench initialPromptId={params.promptId} importPromptId={params.importPromptId} importQuestionId={params.importQuestionId} />
    </AppShell>
  )
}