/** Data location resolution for the TaskWall Host plugin. */

import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

export interface HostConfig {
  /** Absolute directory holding `tasks.json`; defaults to `<DSH_HOME>/taskwall`. */
  dataDir?: string
  /** How many daily backup files to keep. Defaults to 10. */
  backupKeep?: number
}

export interface ResolvedDataDir {
  dir: string
  /** Where the path came from, for diagnostics only. */
  source: 'config' | 'dsh-home' | 'os-home'
}

function dshHome(): { value: string; source: 'dsh-home' | 'os-home' } {
  const configured = process.env.DSH_HOME?.trim()
  if (configured !== undefined && configured.length > 0) {
    return { value: configured, source: 'dsh-home' }
  }
  return { value: join(homedir(), '.dsh'), source: 'os-home' }
}

/** Resolve the data directory without creating it and without accepting a relative config path. */
export function resolveDataDir(config: HostConfig | undefined): ResolvedDataDir {
  const configured = config?.dataDir?.trim()
  if (configured !== undefined && configured.length > 0) {
    if (!/(^[a-zA-Z]:[\\/]|[\\/]{2}|^\/)/.test(configured)) {
      throw new Error('taskwall: config.dataDir must be an absolute path')
    }
    return { dir: resolve(configured), source: 'config' }
  }
  const home = dshHome()
  return { dir: join(home.value, 'taskwall'), source: home.source }
}

export function backupKeep(config: HostConfig | undefined): number {
  const value = config?.backupKeep
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) return 10
  return Math.min(100, Math.max(1, value))
}
