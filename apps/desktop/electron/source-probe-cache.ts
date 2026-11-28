import { createHash } from 'node:crypto'
import { readdirSync, statSync } from 'node:fs'
import path from 'node:path'

import { execProbe } from './backend-probes'

type ProbeOptions = Parameters<typeof execProbe>[2]
interface ProbeEntry {
  promise: Promise<void>
  expiresAt: number
}
const probes = new Map<string, ProbeEntry>()
const SUCCESS_TTL_MS = 30_000
const MAX_ENTRIES = 32

function fileStamp(file: string): string {
  try {
    const stat = statSync(file)

    return `${file}:${stat.dev}:${stat.ino}:${stat.size}:${stat.mtimeMs}:${stat.ctimeMs}`
  } catch {
    return `${file}:missing`
  }
}

function runtimeStamps(root: string, home?: string): string[] {
  const files = ['hermes_cli/main.py', 'hermes_bootstrap.py', 'pyproject.toml', 'uv.lock', 'pm/lock.json'].map(file =>
    path.join(root, file)
  )

  if (home) {
    const installs = path.join(home, 'installs')

    try {
      for (const entry of readdirSync(installs, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          files.push(path.join(installs, entry.name, 'facts.json'))
        }
      }
    } catch {
      // An older installation may not have PM generation records.
    }
  }

  return files.sort().map(fileStamp)
}

/** Reuse a real successful probe during one boot, never an existence-only verdict.
 * PM commits, launcher changes and environment changes invalidate it immediately. */
export function probeSourceLauncher(command: string, options: ProbeOptions, home?: string): Promise<void> {
  const env = options.env ?? process.env

  const key = createHash('sha256')
    .update(
      JSON.stringify({
        command,
        home,
        cwd: options.cwd,
        shell: options.shell,
        launcher: fileStamp(command.replace(/^"|"$/g, '')),
        runtime: runtimeStamps(options.cwd ?? '.', home),
        env: Object.keys(env)
          .sort()
          .map(name => [name, env[name]])
      })
    )
    .digest('hex')

  const existing = probes.get(key)

  if (existing && existing.expiresAt > Date.now()) {
    return existing.promise
  }

  for (const [oldKey, entry] of probes) {
    if (entry.expiresAt <= Date.now()) {
      probes.delete(oldKey)
    }
  }

  if (probes.size >= MAX_ENTRIES) {
    probes.delete(probes.keys().next().value!)
  }

  const entry: ProbeEntry = { expiresAt: Infinity, promise: Promise.resolve() }
  entry.promise = execProbe(command, ['--version'], options).then(
    () => {
      entry.expiresAt = Date.now() + SUCCESS_TTL_MS
    },
    error => {
      probes.delete(key)
      throw error
    }
  )
  probes.set(key, entry)

  return entry.promise
}
