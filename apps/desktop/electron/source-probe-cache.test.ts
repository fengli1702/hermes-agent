import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { execProbe } from './backend-probes'
import { probeSourceLauncher } from './source-probe-cache'

vi.mock('./backend-probes', () => ({ execProbe: vi.fn(async () => undefined) }))
let home: string
let command: string
const options = () => ({ cwd: home, env: { HERMES_HOME: home }, stdio: 'ignore' as const, timeout: 1000 })

beforeEach(() => {
  home = fs.mkdtempSync(path.join(os.tmpdir(), 'hermes-probe-cache-'))
  command = path.join(home, 'hermes')
  fs.writeFileSync(command, 'launcher')
  vi.mocked(execProbe).mockReset().mockResolvedValue(undefined)
})
afterEach(() => {
  vi.restoreAllMocks()
  fs.rmSync(home, { recursive: true, force: true })
})

it('shares a successful validation across concurrent and repeated boot consumers', async () => {
  let finish!: () => void
  vi.mocked(execProbe).mockImplementation(
    () =>
      new Promise<void>(resolve => {
        finish = resolve
      })
  )
  const first = probeSourceLauncher(command, options(), home)
  const second = probeSourceLauncher(command, options(), home)
  expect(execProbe).toHaveBeenCalledOnce()
  finish()
  await Promise.all([first, second])
  await probeSourceLauncher(command, options(), home)
  expect(execProbe).toHaveBeenCalledOnce()
})

it('revalidates after a launcher or committed PM generation changes', async () => {
  await probeSourceLauncher(command, options(), home)
  fs.writeFileSync(command, 'replacement launcher')
  await probeSourceLauncher(command, options(), home)
  const state = path.join(home, 'installs', 'generation')
  fs.mkdirSync(state, { recursive: true })
  fs.writeFileSync(path.join(state, 'facts.json'), '{"generation":2}')
  await probeSourceLauncher(command, options(), home)
  expect(execProbe).toHaveBeenCalledTimes(3)
})

it('does not cache failures or share validation across environments', async () => {
  vi.mocked(execProbe).mockRejectedValueOnce(new Error('runtime unavailable'))
  await expect(probeSourceLauncher(command, options(), home)).rejects.toThrow('runtime unavailable')
  await probeSourceLauncher(command, options(), home)
  await probeSourceLauncher(command, { ...options(), env: { HERMES_HOME: path.join(home, 'other') } }, home)
  expect(execProbe).toHaveBeenCalledTimes(3)
})

it('expires a successful verdict instead of trusting it for the entire app lifetime', async () => {
  const now = vi.spyOn(Date, 'now').mockReturnValue(1000)
  await probeSourceLauncher(command, options(), home)
  now.mockReturnValue(31_001)
  await probeSourceLauncher(command, options(), home)
  expect(execProbe).toHaveBeenCalledTimes(2)
})
