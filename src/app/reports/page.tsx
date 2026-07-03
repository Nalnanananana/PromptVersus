import { FileText } from '@/components/icons/phosphor-client'
import { AppShell } from '@/components/layout/app-shell'
import { PageHeading } from '@/components/layout/page-heading'
import { ReportArchive } from '@/components/report/report-archive'

export default function ReportsPage() {
  return (
    <AppShell active="reports">
      <PageHeading
        titleKey="report.title"
        subtitleKey="report.subtitle"
        variant="section"
        icon={
          <span className="flex h-9 w-9 items-center justify-center rounded-md border border-outline bg-paper-soft text-text-secondary">
            <FileText size={22} weight="duotone" />
          </span>
        }
      />
      <ReportArchive />
    </AppShell>
  )
}