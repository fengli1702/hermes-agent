import { useStore } from '@nanostores/react'
import { act, cleanup, render } from '@testing-library/react'
import { atom, type WritableAtom } from 'nanostores'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { PRIMARY_SESSION_VIEW } from '@/app/chat/session-view'

import { WorkspaceSkinState } from './workspace-skin-state'

const theme = atom('codex-workspace')

vi.mock('@/themes/context', () => ({ useTheme: () => ({ themeName: useStore(theme) }) }))
vi.mock('@/app/chat/session-view', async () => {
  const { atom } = await import('nanostores')

  return {
    PRIMARY_SESSION_VIEW: {
      $reasoningEffort: atom('high'),
      $fast: atom(false),
      $model: atom('test-model'),
      $serviceTier: atom('normal')
    }
  }
})

const effort = PRIMARY_SESSION_VIEW.$reasoningEffort as WritableAtom<string>
const fast = PRIMARY_SESSION_VIEW.$fast as WritableAtom<boolean>
const model = PRIMARY_SESSION_VIEW.$model as WritableAtom<string>
const tier = PRIMARY_SESSION_VIEW.$serviceTier as WritableAtom<string>
const root = () => globalThis.document.documentElement

beforeEach(() => {
  theme.set('codex-workspace')
  effort.set('high')
  fast.set(false)
  model.set('test-model')
  tier.set('normal')
})
afterEach(() => cleanup())

it('changes the workspace stage with the active conversation and clears it when the skin changes', () => {
  render(<WorkspaceSkinState />)

  for (const stage of ['high', 'xhigh', 'max', 'ultra']) {
    act(() => effort.set(stage))
    expect(root().dataset.workspaceEffort).toBe(stage)
  }

  act(() => theme.set('nous'))
  expect(root().dataset.workspaceEffort).toBeUndefined()
  expect(root().dataset.workspaceFast).toBeUndefined()
})

it('adds lightning only while the actual Fast, Ultrafast or fast-model policy is active', () => {
  const view = render(<WorkspaceSkinState />)
  const lightning = () => view.container.querySelector('[data-slot="workspace-lightning"]')
  expect(lightning()).toBeNull()
  act(() => fast.set(true))
  expect(lightning()).not.toBeNull()
  act(() => {
    fast.set(false)
    tier.set('ultrafast')
  })
  expect(lightning()).not.toBeNull()
  act(() => {
    tier.set('normal')
    model.set('test-model-fast')
  })
  expect(lightning()).not.toBeNull()
  act(() => model.set('test-model'))
  expect(lightning()).toBeNull()
  expect(root().dataset.workspaceFast).toBe('false')
})

it('keeps a base form for lower efforts and removes presentation state on unmount', () => {
  effort.set('medium')
  const view = render(<WorkspaceSkinState />)
  expect(root().dataset.workspaceEffort).toBe('high')
  view.unmount()
  expect(root().dataset.workspaceEffort).toBeUndefined()
  expect(root().dataset.workspaceFast).toBeUndefined()
})
