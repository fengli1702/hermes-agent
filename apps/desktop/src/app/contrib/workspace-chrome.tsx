import { ConfirmHost } from '@/components/confirm-host'
import { ExternalOpenFailedDialog } from '@/components/external-open-failed-dialog'
import { NotificationStack } from '@/components/notifications'
import { SendDiagnosticsHost } from '@/components/send-diagnostics-dialog'
import { WorkspaceSkinState } from '@/components/workspace-skin-state'

import { PreviewSigninsBoot } from './hooks/use-preview-signins-boot'

/** Shared chrome, kept outside session surfaces so styling has one owner. */
export function WorkspaceChrome() {
  return (
    <>
      <WorkspaceSkinState />
      <NotificationStack />
      <ConfirmHost />
      <PreviewSigninsBoot />
      <SendDiagnosticsHost />
      <ExternalOpenFailedDialog />
    </>
  )
}
