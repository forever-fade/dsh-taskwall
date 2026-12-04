/** Browser transport for the TaskWall Host route. The page is served by the Host (Web) or `dsh-app://` (Desktop). */

import { PROTOCOL_VERSION } from '../shared/limits.ts'
import type { Command, StoreFile, TaskwallError } from '../shared/types.ts'

export interface SnapshotPayload {
  snapshot: StoreFile
  warnings: string[]
  dataDir: string
  backupKeep: number
  readOnly: boolean
}

export interface DispatchPayload {
  changed: string[]
  snapshot: StoreFile
}

export interface ExportPayload {
  filename: string
  json: string
}

export interface ImportPayload {
  added: number
  updated: number
  skipped: number
  total: number
  snapshot: StoreFile
  warnings: string[]
}

export interface ImportPreviewPayload {
  added: number
  updated: number
  skipped: number
  total: number
  warnings: string[]
}

export interface BackupEntry {
  name: string
  date: string
  bytes: number
}

export class TransportError extends Error {
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = 'TransportError'
    this.code = code
  }
}

interface RpcResponse {
  ok?: unknown
  result?: unknown
  error?: unknown
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toTransportError(raw: unknown): TransportError {
  if (isRecord(raw) && typeof raw.code === 'string' && typeof raw.message === 'string') {
    return new TransportError(raw.code, raw.message)
  }
  return new TransportError('taskwall/internal', 'The Host request failed.')
}

/** JSON-RPC client bound to one relative endpoint. */
export class RpcTransport {
  constructor(private readonly endpoint = 'api/taskwall/rpc') {}

  async snapshot(): Promise<SnapshotPayload> {
    return await this.request<SnapshotPayload>('snapshot', {})
  }

  async dispatch(command: Command): Promise<DispatchPayload> {
    return await this.request<DispatchPayload>('dispatch', { command })
  }

  async exportData(): Promise<ExportPayload> {
    return await this.request<ExportPayload>('export', {})
  }

  async importData(json: string, mode: 'merge' | 'replace'): Promise<ImportPayload> {
    return await this.request<ImportPayload>('import', { json, mode })
  }

  async inspectImport(json: string, mode: 'merge' | 'replace'): Promise<ImportPreviewPayload> {
    return await this.request<ImportPreviewPayload>('inspectImport', { json, mode })
  }

  async listBackups(): Promise<{ backups: BackupEntry[] }> {
    return await this.request<{ backups: BackupEntry[] }>('backups', {})
  }

  async restoreBackup(name: string): Promise<ImportPayload> {
    return await this.request<ImportPayload>('restoreBackup', { name })
  }

  private async request<T>(method: string, params: Record<string, unknown>): Promise<T> {
    const controller = new AbortController()
    const timer = setTimeout(() => { controller.abort() }, 10_000)
    let response: Response
    try {
      response = await fetch(this.endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ protocolVersion: PROTOCOL_VERSION, method, params }),
        signal: controller.signal,
        cache: 'no-store',
        credentials: 'same-origin',
      })
    } catch (error) {
      throw new TransportError(
        'taskwall/io-error',
        error instanceof Error && error.name === 'AbortError' ? 'The Host request timed out.' : 'The Host is unreachable.',
      )
    } finally {
      clearTimeout(timer)
    }
    if (!response.ok) {
      let code = response.status === 413 ? 'taskwall/too-large'
        : response.status === 400 ? 'taskwall/invalid-input'
          : response.status === 401 || response.status === 403 ? 'taskwall/io-error'
            : 'taskwall/internal'
      let message = `The Host answered HTTP ${String(response.status)}.`
      try {
        const body: unknown = await response.json()
        if (isRecord(body) && isRecord(body.error) && typeof body.error.code === 'string') {
          code = body.error.code
          if (typeof body.error.message === 'string') message = body.error.message
        }
      } catch {
        // Keep the status-based fallback.
      }
      throw new TransportError(code, message)
    }
    let body: unknown
    try {
      body = await response.json()
    } catch {
      throw new TransportError('taskwall/io-error', 'The Host answered with invalid JSON.')
    }
    if (!isRecord(body)) throw new TransportError('taskwall/io-error', 'The Host answered with an invalid envelope.')
    const envelope = body as RpcResponse
    if (envelope.ok === true) return envelope.result as T
    if (envelope.ok === false) throw toTransportError(envelope.error)
    throw new TransportError('taskwall/io-error', 'The Host answered with an invalid envelope.')
  }
}

/** Describe a Taskwall error for the toast line; the page localizes known codes. */
export function describeError(error: unknown): { code: TaskwallError['code'] | 'taskwall/io-error'; message: string } {
  if (error instanceof TransportError) {
    return { code: error.code as TaskwallError['code'], message: error.message }
  }
  return { code: 'taskwall/internal', message: error instanceof Error ? error.message : String(error) }
}
