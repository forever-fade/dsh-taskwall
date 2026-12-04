/** Parsing, normalization, and serialization of the on-disk store file. */

import { taskwallError } from './errors.ts'
import {
  ARCHIVE_REASONS,
  MAX_TASKS,
  MAX_NOTES_LENGTH,
  MAX_TITLE_LENGTH,
  SCHEMA_VERSION,
  TASK_COLORS,
  TASK_PHASES,
  UUID_RE,
} from './limits.ts'
import { isValidISODate } from './timeline.ts'
import type { StoreFile, Task, TaskwallError } from './types.ts'

export interface ParseStoreSuccess {
  ok: true
  state: StoreFile
  warnings: string[]
}

export type ParseStoreResult = ParseStoreSuccess | { ok: false; error: TaskwallError }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isString(value: unknown, max = Number.POSITIVE_INFINITY): value is string {
  return typeof value === 'string' && value.length <= max
}

function isInt(value: unknown, min = 0): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min
}

function normalizeTask(raw: unknown, now: string, warnings: string[]): { task?: Task; warning?: string } {
  if (!isRecord(raw)) return { warning: 'task entry is not an object' }
  const id = raw.id
  if (typeof id !== 'string' || !UUID_RE.test(id)) return { warning: 'task id is not a UUID' }
  const title = raw.title
  if (!isString(title, MAX_TITLE_LENGTH) || title.trim().length === 0) {
    return { warning: `task ${id} has an invalid title` }
  }
  const notes = isString(raw.notes)
    ? raw.notes.slice(0, MAX_NOTES_LENGTH)
    : ''
  if (isString(raw.notes) && raw.notes.length > MAX_NOTES_LENGTH) {
    warnings.push(`task ${id} notes were truncated to ${String(MAX_NOTES_LENGTH)} characters`)
  }
  const phase = typeof raw.phase === 'string' && (TASK_PHASES as readonly string[]).includes(raw.phase)
    ? raw.phase as Task['phase']
    : undefined
  if (phase === undefined) return { warning: `task ${id} has an invalid phase` }

  const createdAt = isString(raw.createdAt) ? raw.createdAt : now
  const updatedAt = isString(raw.updatedAt) ? raw.updatedAt : createdAt
  const task: Task = {
    id,
    title,
    notes,
    phase,
    done: raw.done === true,
    order: isInt(raw.order) ? raw.order : 0,
    createdAt,
    updatedAt,
    revision: isInt(raw.revision, 1) ? raw.revision : 1,
  }
  if (isString(raw.startAt) && isValidISODate(raw.startAt)) task.startAt = raw.startAt
  else if (raw.startAt !== undefined && raw.startAt !== null) warnings.push(`task ${id} has an invalid startAt and it was dropped`)
  if (isString(raw.dueAt) && isValidISODate(raw.dueAt)) task.dueAt = raw.dueAt
  else if (raw.dueAt !== undefined && raw.dueAt !== null) warnings.push(`task ${id} has an invalid dueAt and it was dropped`)
  if (typeof raw.color === 'string' && (TASK_COLORS as readonly string[]).includes(raw.color)) {
    task.color = raw.color as NonNullable<Task['color']>
  }
  if (isString(raw.completedAt)) task.completedAt = raw.completedAt
  if (isString(raw.archivedAt)) task.archivedAt = raw.archivedAt
  if (typeof raw.archiveReason === 'string' && (ARCHIVE_REASONS as readonly string[]).includes(raw.archiveReason)) {
    task.archiveReason = raw.archiveReason as NonNullable<Task['archiveReason']>
  }
  if (isString(raw.deletedAt)) task.deletedAt = raw.deletedAt
  if (raw.previousPhase === 'board' || raw.previousPhase === 'archive') task.previousPhase = raw.previousPhase

  if (task.phase === 'archive') {
    task.archivedAt ??= updatedAt
    task.archiveReason ??= 'completed'
    if (task.done) task.completedAt ??= task.archivedAt
  } else {
    task.done = false
    delete task.completedAt
    delete task.archivedAt
    delete task.archiveReason
  }
  if (task.phase === 'trash') {
    task.deletedAt ??= updatedAt
    task.previousPhase ??= 'board'
  } else {
    delete task.deletedAt
    delete task.previousPhase
  }
  if (task.startAt !== undefined && task.dueAt !== undefined && task.dueAt < task.startAt) {
    warnings.push(`task ${id} had dueAt earlier than startAt; dueAt was dropped`)
    delete task.dueAt
  }
  return { task }
}

/**
 * Parse and normalize a stored file. Unknown-but-compatible records are repaired or skipped
 * with warnings; an incompatible schema is rejected.
 */
export function parseStore(raw: unknown, now: string): ParseStoreResult {
  if (raw === undefined || raw === null) {
    return { ok: true, state: { schemaVersion: SCHEMA_VERSION, app: 'dsh-taskwall', revision: 0, updatedAt: now, tasks: [] }, warnings: [] }
  }
  if (!isRecord(raw)) return { ok: false, error: taskwallError('taskwall/invalid-input', 'Store file is not an object.') }
  if (raw.app !== 'dsh-taskwall') {
    return { ok: false, error: taskwallError('taskwall/invalid-input', 'Store file does not belong to TaskWall.') }
  }
  const version = raw.schemaVersion
  if (!isInt(version, 1)) return { ok: false, error: taskwallError('taskwall/invalid-input', 'Store file has no schemaVersion.') }
  if (version > SCHEMA_VERSION) {
    return { ok: false, error: taskwallError('taskwall/unsupported-version', `Store schema ${String(version)} is newer than ${String(SCHEMA_VERSION)}.`) }
  }
  if (!Array.isArray(raw.tasks)) return { ok: false, error: taskwallError('taskwall/invalid-input', 'Store file has no tasks array.') }

  const warnings: string[] = []
  const tasks: Task[] = []
  const seen = new Set<string>()
  for (const entry of raw.tasks) {
    const normalized = normalizeTask(entry, now, warnings)
    if (normalized.task === undefined) {
      warnings.push(normalized.warning ?? 'task entry was skipped')
      continue
    }
    if (seen.has(normalized.task.id)) {
      warnings.push(`duplicate task ${normalized.task.id} was skipped`)
      continue
    }
    seen.add(normalized.task.id)
    tasks.push(normalized.task)
    if (tasks.length >= MAX_TASKS) {
      warnings.push('task limit reached; remaining tasks were skipped')
      break
    }
  }

  const revision = isInt(raw.revision) ? raw.revision : 0
  const updatedAt = isString(raw.updatedAt) ? raw.updatedAt : now
  return {
    ok: true,
    state: { schemaVersion: SCHEMA_VERSION, app: 'dsh-taskwall', revision, updatedAt, tasks },
    warnings,
  }
}

/** Serialize a store snapshot as pretty JSON with a trailing newline. */
export function serializeStore(state: StoreFile): string {
  return `${JSON.stringify(state, null, 2)}\n`
}
