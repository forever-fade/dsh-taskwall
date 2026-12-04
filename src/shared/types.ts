/** TaskWall domain types shared by Host and Client. */

import type { ARCHIVE_REASONS, TASK_COLORS, TASK_PHASES } from './limits.ts'

export type TaskPhase = (typeof TASK_PHASES)[number]
export type TaskColor = (typeof TASK_COLORS)[number]
export type ArchiveReason = (typeof ARCHIVE_REASONS)[number]

export interface Task {
  id: string
  title: string
  notes: string
  phase: TaskPhase
  done: boolean
  startAt?: string
  dueAt?: string
  color?: TaskColor
  order: number
  createdAt: string
  updatedAt: string
  completedAt?: string
  archivedAt?: string
  archiveReason?: ArchiveReason
  deletedAt?: string
  previousPhase?: 'board' | 'archive'
  revision: number
}

export interface StoreFile {
  schemaVersion: number
  app: string
  revision: number
  updatedAt: string
  tasks: Task[]
}

/** Editable fields; `null` clears an optional field. */
export interface TaskPatch {
  title?: string
  notes?: string
  startAt?: string | null
  dueAt?: string | null
  color?: TaskColor | null
}

export interface CreateCommand {
  kind: 'create'
  id: string
  title: string
  notes?: string
  startAt?: string
  dueAt?: string
  color?: TaskColor
}

export interface UpdateCommand {
  kind: 'update'
  id: string
  baseRevision: number
  patch: TaskPatch
}

export interface CompleteCommand {
  kind: 'complete'
  id: string
  baseRevision: number
}

export interface ArchiveCommand {
  kind: 'archive'
  id: string
  baseRevision: number
  reason: ArchiveReason
}

export interface RestoreCommand {
  kind: 'restore'
  id: string
  baseRevision: number
}

export interface TrashCommand {
  kind: 'trash'
  id: string
  baseRevision: number
}

export interface UndeleteCommand {
  kind: 'undelete'
  id: string
  baseRevision: number
}

export interface PurgeCommand {
  kind: 'purge'
  id: string
  baseRevision: number
}

export interface EmptyTrashCommand {
  kind: 'emptyTrash'
  baseRevision: number
}

export interface ReorderCommand {
  kind: 'reorder'
  ids: string[]
  baseRevision: number
}

export type Command =
  | CreateCommand
  | UpdateCommand
  | CompleteCommand
  | ArchiveCommand
  | RestoreCommand
  | TrashCommand
  | UndeleteCommand
  | PurgeCommand
  | EmptyTrashCommand
  | ReorderCommand

export type TaskwallErrorCode =
  | 'taskwall/invalid-input'
  | 'taskwall/not-found'
  | 'taskwall/conflict'
  | 'taskwall/too-large'
  | 'taskwall/io-error'
  | 'taskwall/unsupported-version'
  | 'taskwall/internal'

export interface TaskwallError {
  code: TaskwallErrorCode
  message: string
  details?: Record<string, unknown>
}

export type CommandResult =
  | { ok: true; state: StoreFile; changed: string[] }
  | { ok: false; error: TaskwallError }
