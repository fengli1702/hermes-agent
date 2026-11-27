import { cn } from '@/lib/utils'

/** A local workspace's mark: a quiet code symbol, independent of gateway identity. */
export function WorkspaceMark({ className, ...props }: React.ComponentProps<'svg'>) {
  return (
    <svg
      aria-hidden="true"
      className={cn('size-16 shrink-0 text-foreground', className)}
      data-slot="workspace-mark"
      fill="none"
      viewBox="0 0 64 64"
      {...props}
    >
      <rect fill="currentColor" height="64" rx="19" width="64" />
      <path
        d="m25 22-10 10 10 10m14-20 10 10-10 10M35 19l-6 26"
        stroke="var(--background)"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="3.5"
      />
    </svg>
  )
}
