/** Client-side observable store: snapshot loading, optimistic commands, rollback, and refresh. */

import { applyCommand } from '../shared/reducer.ts'
import type { Command, StoreFile } from '../shared/types.ts'
import { describeError, RpcTransport } from './transport.ts'
import type { BackupEntry, ExportPayload, ImportPayload, ImportPreviewPayload } from './transport.ts'

export type LoadStatus = 'loading' | 'ready' | 'error'

export interface StoreError {
  code: string
  message: string
}

export interface StoreState {
  status: LoadStatus
  file: StoreFile | null
  error: StoreError | null
  warnings: string[]
  dataDir: string
  backupKeep: number
  readOnly: boolean
}

export interface DispatchOutcome {
  ok: boolean
  error?: StoreError
}

const initialState: StoreState = {
  status: 'loading',
  file: null,
  error: null,
  warnings: [],
  dataDir: '',
  backupKeep: 10,
  readOnly: false,
}

/** One TaskWall client store; React subscribes through `useSyncExternalStore`. */
export class TaskwallStore {
  private state: StoreState = initialState
  private readonly listeners = new Set<() => void>()
  private refreshing: Promise<void> | null = null
  /** Serializes mutations so an older optimistic snapshot cannot overwrite a newer one. */
  private writeChain: Promise<unknown> = Promise.resolve()

  constructor(
    private readonly transport: RpcTransport,
    private readonly now: () => Date = () => new Date(),
  ) {}

  readonly getSnapshot = (): StoreState => this.state

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  private setState(patch: Partial<StoreState>): void {
    this.state = { ...this.state, ...patch }
    for (const listener of this.listeners) listener()
  }

  task(id: string) {
    return this.state.file?.tasks.find(task => task.id === id)
  }

  async exportData(): Promise<ExportPayload> {
    return await this.transport.exportData()
  }

  /** Import a JSON backup; the Host validates and merges it, then returns the new snapshot. */
  async importData(json: string, mode: 'merge' | 'replace'): Promise<{ ok: true; result: ImportPayload } | { ok: false; error: StoreError }> {
    if (this.state.readOnly) {
      return { ok: false, error: { code: 'taskwall/io-error', message: 'The data file needs recovery; writing is disabled.' } }
    }
    try {
      const result = await this.transport.importData(json, mode)
      this.setState({ status: 'ready', file: result.snapshot, warnings: result.warnings, error: null })
      return { ok: true, result }
    } catch (error) {
      const described = describeError(error)
      return { ok: false, error: { code: described.code, message: described.message } }
    }
  }

  /** Compute import counts without writing. */
  async inspectImport(json: string, mode: 'merge' | 'replace'): Promise<{ ok: true; result: ImportPreviewPayload } | { ok: false; error: StoreError }> {
    try {
      const result = await this.transport.inspectImport(json, mode)
      return { ok: true, result }
    } catch (error) {
      const described = describeError(error)
      return { ok: false, error: { code: described.code, message: described.message } }
    }
  }

  async listBackups(): Promise<{ ok: true; backups: BackupEntry[] } | { ok: false; error: StoreError }> {
    try {
      const result = await this.transport.listBackups()
      return { ok: true, backups: result.backups }
    } catch (error) {
      const described = describeError(error)
      return { ok: false, error: { code: described.code, message: described.message } }
    }
  }

  async restoreBackup(name: string): Promise<{ ok: true; result: ImportPayload } | { ok: false; error: StoreError }> {
    if (this.state.readOnly) {
      return { ok: false, error: { code: 'taskwall/io-error', message: 'The data file needs recovery; writing is disabled.' } }
    }
    try {
      const result = await this.transport.restoreBackup(name)
      this.setState({ status: 'ready', file: result.snapshot, warnings: result.warnings, error: null })
      return { ok: true, result }
    } catch (error) {
      const described = describeError(error)
      return { ok: false, error: { code: described.code, message: described.message } }
    }
  }

  async refresh(): Promise<void> {
    if (this.refreshing !== null) return await this.refreshing
    const run = (async (): Promise<void> => {
      try {
        const payload = await this.transport.snapshot()
        this.setState({
          status: 'ready',
          file: payload.snapshot,
          warnings: payload.warnings,
          dataDir: payload.dataDir,
          backupKeep: payload.backupKeep,
          readOnly: payload.readOnly === true,
          error: null,
        })
      } catch (error) {
        const described = describeError(error)
        this.setState({
          status: this.state.file === null ? 'error' : 'ready',
          error: { code: described.code, message: described.message },
        })
      } finally {
        this.refreshing = null
      }
    })()
    this.refreshing = run
    return await run
  }

  /**
   * Apply a command optimistically, then replace the snapshot with the Host answer.
   * A failed Host request restores the previous snapshot (and refreshes after a conflict).
   * Mutations are serialized: the optimistic base is always the latest confirmed state.
   */
  dispatch(command: Command): Promise<DispatchOutcome> {
    const run = (): Promise<DispatchOutcome> => this.dispatchNow(command)
    const next = this.writeChain.then(run, run)
    this.writeChain = next.then(() => undefined, () => undefined)
    return next
  }

  private async dispatchNow(command: Command): Promise<DispatchOutcome> {
    const current = this.state.file
    if (current === null) {
      return { ok: false, error: { code: 'taskwall/internal', message: 'The task store is not loaded.' } }
    }
    if (this.state.readOnly) {
      return { ok: false, error: { code: 'taskwall/io-error', message: 'The data file needs recovery; writing is disabled.' } }
    }
    const optimistic = applyCommand(current, command, this.now().toISOString())
    if (!optimistic.ok) {
      return { ok: false, error: { code: optimistic.error.code, message: optimistic.error.message } }
    }
    const previous = current
    this.setState({ status: 'ready', file: optimistic.state, error: null })
    try {
      const result = await this.transport.dispatch(command)
      this.setState({ file: result.snapshot, error: null })
      return { ok: true }
    } catch (error) {
      const described = describeError(error)
      this.setState({ file: previous, error: { code: described.code, message: described.message } })
      if (described.code === 'taskwall/conflict') await this.refresh()
      return { ok: false, error: { code: described.code, message: described.message } }
    }
  }
}
