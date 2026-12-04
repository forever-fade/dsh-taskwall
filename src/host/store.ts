/** Local JSON store with a serialized write queue, atomic replacement, and backups. */

import { copyFile, mkdir, open, readdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { failed } from '../shared/errors.ts'
import { mergeImported, type ImportMode, type ImportSummary } from '../shared/import.ts'
import { parseStore, serializeStore } from '../shared/migrations.ts'
import { applyCommand, emptyStore } from '../shared/reducer.ts'
import type { Command, CommandResult, StoreFile, Task, TaskwallError } from '../shared/types.ts'

const DATA_FILE = 'tasks.json'
const PREVIOUS_FILE = 'tasks.previous.json'
const BACKUP_DIR = 'backups'

export interface OpenOptions {
  dir: string
  backupKeep: number
}

export interface SnapshotResult {
  snapshot: StoreFile
  warnings: string[]
  dataDir: string
  /** Configured number of daily backups to keep. */
  backupKeep: number
  /** True when the data file could not be recovered: reads are allowed, writes are refused. */
  readOnly: boolean
}

export interface ImportPreview {
  added: number
  updated: number
  skipped: number
  total: number
}

export interface ImportResult {
  added: number
  updated: number
  skipped: number
  total: number
  snapshot: StoreFile
}

export type ImportOutcome =
  | { ok: true; result: ImportResult }
  | { ok: false; error: TaskwallError }

export interface BackupEntry {
  name: string
  /** `YYYY-MM-DD` derived from the file name. */
  date: string
  bytes: number
}

class UnsupportedStoreVersionError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UnsupportedStoreVersionError'
  }
}

interface LoadedStore {
  state: StoreFile
  warnings: string[]
  readOnly: boolean
}

function errorCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code
    if (typeof code === 'string') return code
  }
  return undefined
}

/** Move an unreadable store file aside instead of overwriting it on the next write. */
async function quarantine(file: string, warnings: string[]): Promise<void> {
  const target = `${file}.corrupt-${String(Date.now())}.json`
  try {
    await rename(file, target)
    warnings.push(`unreadable store file was moved to ${target}`)
  } catch {
    warnings.push('an unreadable store file could not be moved aside')
  }
}

function parseFileText(text: string, now: string): ReturnType<typeof parseStore> | { ok: false; fatal: string } {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, fatal: 'not valid JSON' }
  }
  try {
    return parseStore(raw, now)
  } catch (error) {
    return { ok: false, fatal: error instanceof Error ? error.message : 'parse failure' }
  }
}

/**
 * One TaskWall data file. Mutations are serialized; a failed write leaves the previous state intact.
 */
export class TaskStore {
  private state: StoreFile
  private readonly warnings: string[]
  private readonly dir: string
  private readonly backupKeep: number
  private readonly readOnly: boolean
  private writeChain: Promise<void> = Promise.resolve()
  private closed = false

  private constructor(loaded: LoadedStore, options: OpenOptions) {
    this.state = loaded.state
    this.warnings = loaded.warnings
    this.readOnly = loaded.readOnly
    this.dir = options.dir
    this.backupKeep = options.backupKeep
  }

  static async open(options: OpenOptions): Promise<TaskStore> {
    await mkdir(options.dir, { recursive: true, mode: 0o700 })
    const now = new Date().toISOString()
    const loaded = await TaskStore.load(options.dir, now)
    const store = new TaskStore(loaded, options)
    // Create the data file even before the first task so the documented path always exists.
    const main = join(options.dir, DATA_FILE)
    if (!loaded.readOnly && await TaskStore.readText(main) === undefined) {
      await store.persist(serializeStore(loaded.state), { dailyBackup: false }).catch(() => undefined)
    }
    return store
  }

  private static async load(dir: string, now: string): Promise<LoadedStore> {
    const warnings: string[] = []
    const main = join(dir, DATA_FILE)
    const previous = join(dir, PREVIOUS_FILE)
    let dataUnrecoverable = false

    const mainText = await TaskStore.readText(main)
    if (mainText !== undefined) {
      const parsed = parseFileText(mainText, now)
      if ('fatal' in parsed) {
        warnings.push(`main store rejected: ${parsed.fatal}`)
        await quarantine(main, warnings)
        dataUnrecoverable = true
      } else if (parsed.ok) {
        warnings.push(...parsed.warnings)
        return { state: parsed.state, warnings, readOnly: false }
      } else if (parsed.error.code === 'taskwall/unsupported-version') {
        throw new UnsupportedStoreVersionError(parsed.error.message)
      } else {
        warnings.push(`main store rejected: ${parsed.error.code}`)
        await quarantine(main, warnings)
        dataUnrecoverable = true
      }
    }

    const previousText = await TaskStore.readText(previous)
    if (previousText !== undefined) {
      const parsed = parseFileText(previousText, now)
      if ('fatal' in parsed) {
        warnings.push(`previous store rejected: ${parsed.fatal}`)
        await quarantine(previous, warnings)
        dataUnrecoverable = true
      } else if (parsed.ok) {
        warnings.push('recovered from the previous store copy')
        return { state: parsed.state, warnings, readOnly: false }
      } else if (parsed.error.code === 'taskwall/unsupported-version') {
        throw new UnsupportedStoreVersionError(parsed.error.message)
      } else {
        warnings.push(`previous store rejected: ${parsed.error.code}`)
        await quarantine(previous, warnings)
        dataUnrecoverable = true
      }
    }

    const recovered = await TaskStore.recoverFromBackups(dir, now, warnings)
    if (recovered !== undefined) return { state: recovered, warnings, readOnly: false }
    if (dataUnrecoverable) {
      warnings.push('no recoverable copy was found; writes are disabled until the data directory is fixed')
      return { state: emptyStore(now), warnings, readOnly: true }
    }
    return { state: emptyStore(now), warnings, readOnly: false }
  }

  /** Try the newest daily backup; returns the first parseable store. */
  private static async recoverFromBackups(dir: string, now: string, warnings: string[]): Promise<StoreFile | undefined> {
    const backupDir = join(dir, BACKUP_DIR)
    let names: string[]
    try {
      names = (await readdir(backupDir)).filter(name => /^tasks-\d{8}\.json$/.test(name)).sort().reverse()
    } catch {
      return undefined
    }
    for (const name of names) {
      const text = await TaskStore.readText(join(backupDir, name))
      if (text === undefined) continue
      const parsed = parseFileText(text, now)
      if ('fatal' in parsed) {
        warnings.push(`backup ${name} rejected: ${parsed.fatal}`)
        continue
      }
      if (parsed.ok) {
        warnings.push(`recovered from backup ${name}`)
        return parsed.state
      }
      warnings.push(`backup ${name} rejected: ${parsed.error.code}`)
    }
    return undefined
  }

  private static async readText(file: string): Promise<string | undefined> {
    try {
      return await readFile(file, 'utf8')
    } catch (error) {
      if (errorCode(error) === 'ENOENT') return undefined
      throw error
    }
  }

  getSnapshot(): SnapshotResult {
    return {
      snapshot: this.state,
      warnings: [...this.warnings],
      dataDir: this.dir,
      backupKeep: this.backupKeep,
      readOnly: this.readOnly,
    }
  }

  dispatch(command: Command): Promise<CommandResult> {
    const run = (): Promise<CommandResult> => this.applyAndPersist(command)
    const next = this.writeChain.then(run, run)
    this.writeChain = next.then(() => undefined, () => undefined)
    return next
  }

  importTasks(incoming: readonly Task[], mode: ImportMode): Promise<ImportOutcome> {
    const run = (): Promise<ImportOutcome> => this.applyImport(incoming, mode)
    const next = this.writeChain.then(run, run)
    this.writeChain = next.then(() => undefined, () => undefined)
    return next
  }

  /** Compute merge/replace counts without writing. */
  previewImport(incoming: readonly Task[], mode: ImportMode): ImportPreview {
    const summary = mergeImported(this.state.tasks, incoming, mode)
    return {
      added: summary.added,
      updated: summary.updated,
      skipped: summary.skipped,
      total: mode === 'replace' ? summary.tasks.length : this.state.tasks.length + summary.added,
    }
  }

  /** List daily backup files, newest first. */
  async listBackups(): Promise<BackupEntry[]> {
    const dir = join(this.dir, BACKUP_DIR)
    let names: string[]
    try {
      names = (await readdir(dir)).filter(name => /^tasks-\d{8}\.json$/.test(name)).sort().reverse()
    } catch {
      return []
    }
    const entries: BackupEntry[] = []
    for (const name of names) {
      try {
        const info = await stat(join(dir, name))
        if (!info.isFile()) continue
        const stamp = name.slice('tasks-'.length, 'tasks-'.length + 8)
        entries.push({
          name,
          date: `${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}`,
          bytes: info.size,
        })
      } catch {
        // A disappearing file is skipped.
      }
    }
    return entries
  }

  /** Restore one daily backup with replace semantics; the current file is kept as `previous`. */
  async restoreBackup(name: string): Promise<ImportOutcome> {
    if (!/^tasks-\d{8}\.json$/.test(name)) {
      return { ok: false, error: { code: 'taskwall/invalid-input', message: 'Invalid backup name.' } }
    }
    let text: string
    try {
      text = await readFile(join(this.dir, BACKUP_DIR, name), 'utf8')
    } catch {
      return { ok: false, error: { code: 'taskwall/not-found', message: 'The backup file was not found.' } }
    }
    let raw: unknown
    try {
      raw = JSON.parse(text)
    } catch {
      return { ok: false, error: { code: 'taskwall/invalid-input', message: 'The backup file is not valid JSON.' } }
    }
    const parsed = parseStore(raw, new Date().toISOString())
    if (!parsed.ok) return { ok: false, error: parsed.error }
    return await this.importTasks(parsed.state.tasks, 'replace')
  }

  private async applyImport(incoming: readonly Task[], mode: ImportMode): Promise<ImportOutcome> {
    if (this.closed) return { ok: false, error: { code: 'taskwall/internal', message: 'The task store is closed.' } }
    if (this.readOnly) {
      return {
        ok: false,
        error: { code: 'taskwall/io-error', message: 'The data file needs recovery; writing is disabled to protect the existing files.' },
      }
    }
    const now = new Date().toISOString()
    const summary: ImportSummary = mergeImported(this.state.tasks, incoming, mode)
    const changed = summary.added + summary.updated
    if (mode === 'merge' && changed === 0) {
      return {
        ok: true,
        result: { added: 0, updated: 0, skipped: summary.skipped, total: this.state.tasks.length, snapshot: this.state },
      }
    }
    const nextState: StoreFile = {
      ...this.state,
      revision: this.state.revision + 1,
      updatedAt: now,
      tasks: summary.tasks,
    }
    try {
      await this.persist(serializeStore(nextState))
    } catch {
      return { ok: false, error: { code: 'taskwall/io-error', message: 'The imported data could not be saved.' } }
    }
    this.state = nextState
    return {
      ok: true,
      result: { added: summary.added, updated: summary.updated, skipped: summary.skipped, total: summary.tasks.length, snapshot: nextState },
    }
  }

  private async applyAndPersist(command: Command): Promise<CommandResult> {
    if (this.closed) return failed('taskwall/internal', 'The task store is closed.')
    if (this.readOnly) {
      return failed('taskwall/io-error', 'The data file needs recovery; writing is disabled to protect the existing files.')
    }
    const now = new Date().toISOString()
    const result = applyCommand(this.state, command, now)
    if (!result.ok) return result
    if (result.changed.length === 0) return result
    const text = serializeStore(result.state)
    try {
      await this.persist(text)
    } catch {
      return failed('taskwall/io-error', 'The data file could not be saved.')
    }
    this.state = result.state
    return result
  }

  private async persist(text: string, options: { dailyBackup?: boolean } = {}): Promise<void> {
    const target = join(this.dir, DATA_FILE)
    const temporary = join(this.dir, `${DATA_FILE}.tmp-${String(process.pid)}-${String(Date.now())}`)
    const handle = await open(temporary, 'w', 0o600)
    try {
      await handle.writeFile(text, 'utf8')
      await handle.sync()
    } finally {
      await handle.close()
    }
    try {
      await copyFile(target, join(this.dir, PREVIOUS_FILE)).catch((error: unknown) => {
        if (errorCode(error) !== 'ENOENT') throw error
      })
      await rename(temporary, target)
    } catch (error) {
      await unlink(temporary).catch(() => undefined)
      throw error
    }
    if (options.dailyBackup !== false) await this.dailySnapshot(text).catch(() => undefined)
  }

  /** Best-effort daily snapshot; prunes old files by name. Failures never fail the write. */
  private async dailySnapshot(text: string): Promise<void> {
    const dir = join(this.dir, BACKUP_DIR)
    await mkdir(dir, { recursive: true, mode: 0o700 })
    const file = join(dir, `tasks-${todayStamp()}.json`)
    await writeFile(file, text, { encoding: 'utf8', mode: 0o600, flag: 'wx' }).catch((error: unknown) => {
      if (errorCode(error) !== 'EEXIST') throw error
    })
    const names = (await readdir(dir)).filter(name => /^tasks-\d{8}\.json$/.test(name)).sort()
    const excess = names.length - this.backupKeep
    if (excess > 0) {
      await Promise.all(names.slice(0, excess).map(name => unlink(join(dir, name)).catch(() => undefined)))
    }
  }

  /** Wait for queued writes, then release the store. */
  async close(): Promise<void> {
    this.closed = true
    await this.writeChain
  }
}

function todayStamp(): string {
  const now = new Date()
  return `${String(now.getFullYear()).padStart(4, '0')}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
}
