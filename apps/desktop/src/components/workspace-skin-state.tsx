import { useStore } from '@nanostores/react'
import { useEffect } from 'react'

import { PRIMARY_SESSION_VIEW } from '@/app/chat/session-view'
import { useTheme } from '@/themes/context'

const STAGES = new Set(['high', 'xhigh', 'max', 'ultra'])

/** Presentation only: follow the selected conversation's frozen model policy. */
export function WorkspaceSkinState() {
  const { themeName } = useTheme()
  const effort = useStore(PRIMARY_SESSION_VIEW.$reasoningEffort)
  const fast = useStore(PRIMARY_SESSION_VIEW.$fast)
  const model = useStore(PRIMARY_SESSION_VIEW.$model)
  const serviceTier = useStore(PRIMARY_SESSION_VIEW.$serviceTier!)
  const enabled = themeName === 'codex-workspace'
  const stage = STAGES.has(effort) ? effort : 'high'
  const lightning = fast || serviceTier === 'priority' || serviceTier === 'ultrafast' || /-fast$/i.test(model)

  useEffect(() => {
    if (!enabled) {
      return
    }

    const root = globalThis.document.documentElement
    root.dataset.workspaceEffort = stage
    root.dataset.workspaceFast = String(lightning)

    return () => {
      delete root.dataset.workspaceEffort
      delete root.dataset.workspaceFast
    }
  }, [enabled, stage, lightning])

  if (!enabled || !lightning) {
    return null
  }

  return (
    <svg
      aria-hidden="true"
      data-slot="workspace-lightning"
      fill="none"
      preserveAspectRatio="none"
      viewBox="0 0 1600 1000"
    >
      <path d="M1370 20 1320 160 1390 148 1295 350 1365 312 1310 485M180 90 138 225 190 210 125 375" />
      <path d="M1480 540 1435 665 1495 640 1400 850 1460 825 1405 980" />
    </svg>
  )
}
