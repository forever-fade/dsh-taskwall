/** Runtime validation for wire commands and protocol envelopes. The Host is authoritative. */

import {
  ARCHIVE_REASONS,
  ISO_DATE_RE,
  MAX_IMPORT_BYTES,
  MAX_NOTES_LENGTH,
  MAX_TASKS,
  MAX_TITLE_LENGTH,
  PROTOCOL_VERSION,
  TASK_COLORS,
  UUID_RE,
} from './limits.ts'
import { taskwallError } from './errors.ts'
import { isValidISODate } from './timeline.ts'
import type {
  ArchiveReason,
  Command,
  CreateCommand,
  TaskColor,
  TaskPatch,
  TaskwallError,
  UpdateCommand,
} from './types.ts'

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: TaskwallError }

export type RpcMethod = 'snapshot' | 'dispatch' | 'export' | 'import' | 'inspectImport' | 'backups' | 'restoreBackup'

export interface RpcRequest {
  protocolVersion: typeof PROTOCOL_VERSION
  method: RpcMethod
  params: Record<string, unknown>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function bad(message: string): ParseResult<never> {
  return { ok: false, error: taskwallError('taskwall/invalid-input', message) }
}

function assertKeys(value: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(value).every(key => allowed.includes(key))
}

function readString(
  value: Record<string, unknown>,
  key: string,
  options: { required: boolean; max: number; allowEmpty?: boolean },
): ParseResult<string | undefined> {
  const raw = value[key]
  if (raw === undefined) {
    return options.required ? bad(`${key} is required`) : { ok: true, value: undefined }
  }
  if (typeof raw !== 'string') return bad(`${key} must be a string`)
  if (raw.length > options.max) return bad(`${key} is longer than ${String(options.max)} characters`)
  if (options.allowEmpty !== true && raw.trim().length === 0) return bad(`${key} must not be empty`)
  return { ok: true, value: raw }
}

function readRevision(value: Record<string, unknown>, key: string): ParseResult<number | undefined> {
  const raw = value[key]
  if (raw === undefined) return { ok: true, value: undefined }
  if (typeof raw !== 'number' || !Number.isSafeInteger(raw) || raw < 0) return bad(`${key} must be a non-negative integer`)
  return { ok: true, value: raw }
}

function readRequiredRevision(value: Record<string, unknown>): ParseResult<number> {
  const parsed = readRevision(value, 'baseRevision')
  if (!parsed.ok) return parsed
  if (parsed.value === undefined) return bad('baseRevision is required')
  return { ok: true, value: parsed.value }
}

function readId(value: Record<string, unknown>): ParseResult<string> {
  const parsed = readString(value, 'id', { required: true, max: 64 })
  if (!parsed.ok) return parsed
  const id = parsed.value
  if (id === undefined || !UUID_RE.test(id)) return bad('id must be a UUID')
  return { ok: true, value: id }
}

function readISODate(value: unknown, key: string): ParseResult<string | null | undefined> {
  if (value === undefined) return { ok: true, value: undefined }
  if (value === null) return { ok: true, value: null }
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value) || !isValidISODate(value)) {
    return bad(`${key} must be a real YYYY-MM-DD date`)
  }
  return { ok: true, value }
}

function readColor(value: unknown, key: string): ParseResult<TaskColor | null | undefined> {
  if (value === undefined) return { ok: true, value: undefined }
  if (value === null) return { ok: true, value: null }
  if (typeof value !== 'string' || !(TASK_COLORS as readonly string[]).includes(value)) {
    return bad(`${key} must be one of ${TASK_COLORS.join(', ')}`)
  }
  return { ok: true, value: value as TaskColor }
}

function readDatePair(
  startAt: string | null | undefined,
  dueAt: string | null | undefined,
): TaskwallError | undefined {
  if (typeof startAt === 'string' && typeof dueAt === 'string' && dueAt < startAt) {
    return taskwallError('taskwall/invalid-input', 'dueAt must not be earlier than startAt')
  }
  return undefined
}

function parsePatch(raw: unknown): ParseResult<TaskPatch> {
  if (!isRecord(raw)) return bad('patch must be an object')
  if (Object.keys(raw).length === 0) return bad('patch must not be empty')
  if (!assertKeys(raw, ['title', 'notes', 'startAt', 'dueAt', 'color'])) return bad('patch has unknown fields')
  const patch: TaskPatch = {}
  if (raw.title !== undefined) {
    const parsed = readString(raw, 'title', { required: true, max: MAX_TITLE_LENGTH })
    if (!parsed.ok) return parsed
    if (parsed.value === undefined) return bad('title is required')
    patch.title = parsed.value
  }
  if (raw.notes !== undefined) {
    const parsed = readString(raw, 'notes', { required: true, max: MAX_NOTES_LENGTH, allowEmpty: true })
    if (!parsed.ok) return parsed
    if (parsed.value === undefined) return bad('notes is required')
    patch.notes = parsed.value
  }
  if (raw.startAt !== undefined) {
    const parsed = readISODate(raw.startAt, 'startAt')
    if (!parsed.ok) return parsed
    patch.startAt = parsed.value === undefined ? null : parsed.value
  }
  if (raw.dueAt !== undefined) {
    const parsed = readISODate(raw.dueAt, 'dueAt')
    if (!parsed.ok) return parsed
    patch.dueAt = parsed.value === undefined ? null : parsed.value
  }
  if (raw.color !== undefined) {
    const parsed = readColor(raw.color, 'color')
    if (!parsed.ok) return parsed
    patch.color = parsed.value === undefined ? null : parsed.value
  }
  const dateError = readDatePair(
    Object.hasOwn(patch, 'startAt') ? patch.startAt : undefined,
    Object.hasOwn(patch, 'dueAt') ? patch.dueAt : undefined,
  )
  if (dateError !== undefined) return { ok: false, error: dateError }
  return { ok: true, value: patch }
}

/** Validate one command received from a Client or tool. Unknown fields are rejected. */
export function parseCommand(raw: unknown): ParseResult<Command> {
  if (!isRecord(raw)) return bad('command must be an object')
  const kind = raw.kind
  if (typeof kind !== 'string') return bad('command.kind must be a string')

  switch (kind) {
    case 'create': {
      if (!assertKeys(raw, ['kind', 'id', 'title', 'notes', 'startAt', 'dueAt', 'color'])) return bad('create has unknown fields')
      const id = readId(raw)
      if (!id.ok) return id
      const title = readString(raw, 'title', { required: true, max: MAX_TITLE_LENGTH })
      if (!title.ok) return title
      if (title.value === undefined) return bad('title is required')
      const notes = readString(raw, 'notes', { required: false, max: MAX_NOTES_LENGTH, allowEmpty: true })
      if (!notes.ok) return notes
      const startAt = readISODate(raw.startAt, 'startAt')
      if (!startAt.ok) return startAt
      const dueAt = readISODate(raw.dueAt, 'dueAt')
      if (!dueAt.ok) return dueAt
      const color = readColor(raw.color, 'color')
      if (!color.ok) return color
      const dateError = readDatePair(startAt.value, dueAt.value)
      if (dateError !== undefined) return { ok: false, error: dateError }
      const command: CreateCommand = { kind, id: id.value, title: title.value }
      if (notes.value !== undefined) command.notes = notes.value
      if (startAt.value !== undefined && startAt.value !== null) command.startAt = startAt.value
      if (dueAt.value !== undefined && dueAt.value !== null) command.dueAt = dueAt.value
      if (color.value !== undefined && color.value !== null) command.color = color.value
      return { ok: true, value: command }
    }
    case 'update': {
      if (!assertKeys(raw, ['kind', 'id', 'baseRevision', 'patch'])) return bad('update has unknown fields')
      const id = readId(raw)
      if (!id.ok) return id
      const baseRevision = readRequiredRevision(raw)
      if (!baseRevision.ok) return baseRevision
      const patch = parsePatch(raw.patch)
      if (!patch.ok) return patch
      const command: UpdateCommand = { kind, id: id.value, baseRevision: baseRevision.value, patch: patch.value }
      return { ok: true, value: command }
    }
    case 'complete':
    case 'restore':
    case 'trash':
    case 'undelete':
    case 'purge': {
      if (!assertKeys(raw, ['kind', 'id', 'baseRevision'])) return bad(`${kind} has unknown fields`)
      const id = readId(raw)
      if (!id.ok) return id
      const baseRevision = readRequiredRevision(raw)
      if (!baseRevision.ok) return baseRevision
      return { ok: true, value: { kind, id: id.value, baseRevision: baseRevision.value } }
    }
    case 'archive': {
      if (!assertKeys(raw, ['kind', 'id', 'baseRevision', 'reason'])) return bad('archive has unknown fields')
      const id = readId(raw)
      if (!id.ok) return id
      const baseRevision = readRequiredRevision(raw)
      if (!baseRevision.ok) return baseRevision
      const reason = raw.reason
      if (typeof reason !== 'string' || !(ARCHIVE_REASONS as readonly string[]).includes(reason)) {
        return bad(`reason must be one of ${ARCHIVE_REASONS.join(', ')}`)
      }
      return { ok: true, value: { kind, id: id.value, baseRevision: baseRevision.value, reason: reason as ArchiveReason } }
    }
    case 'emptyTrash': {
      if (!assertKeys(raw, ['kind', 'baseRevision'])) return bad('emptyTrash has unknown fields')
      const baseRevision = readRequiredRevision(raw)
      if (!baseRevision.ok) return baseRevision
      return { ok: true, value: { kind, baseRevision: baseRevision.value } }
    }
    case 'reorder': {
      if (!assertKeys(raw, ['kind', 'ids', 'baseRevision'])) return bad('reorder has unknown fields')
      const baseRevision = readRequiredRevision(raw)
      if (!baseRevision.ok) return baseRevision
      if (!Array.isArray(raw.ids)) return bad('ids must be an array')
      if (raw.ids.length > MAX_TASKS) return bad('ids is too long')
      const ids: string[] = []
      for (const entry of raw.ids) {
        if (typeof entry !== 'string' || !UUID_RE.test(entry)) return bad('ids must contain UUID strings')
        ids.push(entry)
      }
      return { ok: true, value: { kind, ids, baseRevision: baseRevision.value } }
    }
    default:
      return bad(`unknown command kind ${JSON.stringify(kind)}`)
  }
}

/** Validate the RPC envelope and its method-specific params. */
export function parseRpcRequest(raw: unknown): ParseResult<RpcRequest> {
  if (!isRecord(raw)) return bad('request must be an object')
  if (!assertKeys(raw, ['protocolVersion', 'method', 'params'])) return bad('request has unknown fields')
  if (raw.protocolVersion !== PROTOCOL_VERSION) return bad('protocolVersion is not supported')
  const method = raw.method
  if (method !== 'snapshot' && method !== 'dispatch' && method !== 'export' && method !== 'import'
    && method !== 'inspectImport' && method !== 'backups' && method !== 'restoreBackup') return bad('unknown method')
  if (!isRecord(raw.params)) return bad('params must be an object')
  if (method === 'snapshot' || method === 'export' || method === 'backups') {
    if (!assertKeys(raw.params, [])) return bad(`${method} takes no params`)
    return { ok: true, value: { protocolVersion: PROTOCOL_VERSION, method, params: {} } }
  }
  if (method === 'restoreBackup') {
    if (!assertKeys(raw.params, ['name'])) return bad('restoreBackup has unknown params')
    const name = raw.params.name
    if (typeof name !== 'string' || !/^tasks-\d{8}\.json$/.test(name)) return bad('restoreBackup.name is invalid')
    return { ok: true, value: { protocolVersion: PROTOCOL_VERSION, method, params: { name } } }
  }
  if (method === 'import' || method === 'inspectImport') {
    if (!assertKeys(raw.params, ['json', 'mode'])) return bad(`${method} has unknown params`)
    const json = raw.params.json
    if (typeof json !== 'string') return bad(`${method}.json must be a string`)
    if (json.length > MAX_IMPORT_BYTES) return bad(`${method} payload is too large`)
    const mode = raw.params.mode
    if (mode !== 'merge' && mode !== 'replace') return bad(`${method}.mode must be merge or replace`)
    return { ok: true, value: { protocolVersion: PROTOCOL_VERSION, method, params: { json, mode } } }
  }
  if (!assertKeys(raw.params, ['command'])) return bad('dispatch has unknown params')
  return { ok: true, value: { protocolVersion: PROTOCOL_VERSION, method, params: { command: raw.params.command } } }
}

