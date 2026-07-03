import { AppShell } from '@/components/layout/app-shell'
import { PageHeading } from '@/components/layout/page-heading'
import { GuideContent } from './guide-content'

export default function GuidePage() {
  return (
    <AppShell active="guide">
      <div className="space-y-6">
        <PageHeading titleKey="guide.title" subtitleKey="guide.subtitle" />
        <GuideContent />
      </div>
    </AppShell>
  )
}
