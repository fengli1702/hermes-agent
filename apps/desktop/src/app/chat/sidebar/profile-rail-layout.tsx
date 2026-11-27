import { closestCenter, DndContext, type Modifier } from '@dnd-kit/core'
import { horizontalListSortingStrategy, rectSortingStrategy, SortableContext } from '@dnd-kit/sortable'
import type { ComponentProps, CSSProperties, ReactNode, RefObject } from 'react'

import { cn } from '@/lib/utils'

export function nativeProfileRailExpanded(condensed: boolean, fleet: boolean, count: number): boolean {
  return !condensed && !fleet && count > 1
}

export function profileTileStyle(active: boolean): CSSProperties {
  return {
    backgroundColor: active ? 'var(--ui-control-active-background)' : 'var(--ui-control-hover-background)',
    boxShadow: active ? 'inset 0 0 0 1px var(--ui-stroke-primary)' : undefined,
    color: 'var(--ui-text-primary)',
    minHeight: '2.25rem'
  }
}

export function ProfileRailFrame({
  children,
  expanded,
  label
}: {
  children: ReactNode
  expanded: boolean
  label: string
}) {
  return (
    <div
      aria-label={label}
      className={cn('flex min-w-0 items-center', expanded ? 'flex-wrap gap-1.5' : 'gap-0.5')}
      data-layout={expanded ? 'expanded' : 'compact'}
      data-slot="profile-rail"
      data-tip-region=""
      data-tour="profile-rail"
      role="group"
    >
      {children}
    </div>
  )
}

interface ProfileRailScrollerProps {
  children: ReactNode
  contentRef: RefObject<HTMLDivElement | null>
  dragging: boolean
  expanded: boolean
  onScroll: () => void
  scrollMask: string | undefined
  scrollRef: RefObject<HTMLDivElement | null>
}

export function ProfileRailScroller({
  children,
  contentRef,
  dragging,
  expanded,
  onScroll,
  scrollMask,
  scrollRef
}: ProfileRailScrollerProps) {
  return (
    <div
      className={cn(
        'min-w-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        expanded ? 'order-first w-full' : 'flex flex-1 items-center gap-1 overflow-x-auto'
      )}
      onScroll={onScroll}
      ref={scrollRef}
      style={{ maskImage: expanded || dragging ? undefined : scrollMask }}
    >
      <div className={expanded ? 'w-full' : 'flex shrink-0 items-center gap-1'} ref={contentRef}>
        {children}
      </div>
    </div>
  )
}

// Fleet cells remain one horizontal strip; a native label grid uses free 2D dragging.
const stepThroughCells: Modifier = ({ containerNodeRect, draggingNodeRect, transform }) => {
  if (!draggingNodeRect || !containerNodeRect) {
    return { ...transform, y: 0 }
  }

  const pitch = draggingNodeRect.width + 4
  const snapped = Math.round(transform.x / pitch) * pitch
  const minX = containerNodeRect.left - draggingNodeRect.left
  const maxX = containerNodeRect.right - draggingNodeRect.right

  return { ...transform, x: Math.min(maxX, Math.max(minX, snapped)), y: 0 }
}

type ProfileRailSortablesProps = Omit<ComponentProps<typeof DndContext>, 'collisionDetection' | 'modifiers'> & {
  expanded: boolean
  home?: ReactNode
  items: string[]
}

export function ProfileRailSortables({ children, expanded, home, items, ...props }: ProfileRailSortablesProps) {
  return (
    <DndContext collisionDetection={closestCenter} modifiers={expanded ? undefined : [stepThroughCells]} {...props}>
      <SortableContext items={items} strategy={expanded ? rectSortingStrategy : horizontalListSortingStrategy}>
        <div className={expanded ? 'relative grid w-full grid-cols-2 gap-1.5' : 'relative flex items-center gap-1'}>
          {expanded && home}
          {children}
        </div>
      </SortableContext>
    </DndContext>
  )
}
