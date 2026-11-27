import { createPortal } from 'react-dom'

import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useI18n } from '@/i18n'

interface ProfileRailActionsProps {
  container?: HTMLElement | null
  onAll: () => void
  onConnect: () => void
  onCreate: () => void
  onImport: () => void
  onManage: () => void
}

/** Keep infrequent workspace administration out of the machine switcher. */
export function ProfileRailActions({
  container,
  onAll,
  onConnect,
  onCreate,
  onImport,
  onManage
}: ProfileRailActionsProps) {
  const { t } = useI18n()
  const p = t.profiles

  const menu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button aria-label={p.manageProfiles} className="[-webkit-app-region:no-drag]" size="icon-xs" variant="ghost">
          <Codicon name="ellipsis" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52" side="bottom">
        <DropdownMenuItem onSelect={onAll}>{p.showAllProfiles}</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onCreate}>{p.newProfile}</DropdownMenuItem>
        <DropdownMenuItem onSelect={onImport}>{p.importProfile}</DropdownMenuItem>
        <DropdownMenuItem onSelect={onManage}>{p.manageProfiles}</DropdownMenuItem>
        <DropdownMenuItem onSelect={onConnect}>{p.connectGateway}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  return container ? createPortal(menu, container) : menu
}
