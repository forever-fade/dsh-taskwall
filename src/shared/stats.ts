/** Derived archive and trash statistics. Pure functions, shared by any shell. */

import type { Task } from './types.ts'

const DAY_MS = 86_400_000

export interface ArchiveStats {
  /** All archived tasks. */
  total: number
  /** Archived as completed. */
  completed: number
  /** Archived as cancelled. */
  cancelled: number
  /** Completed within the last seven days. */
  recentCompleted: number
  /** Completed share of the archive, 0–100. */
  completionRate: number
  /** Mean days from creation to completion, or null when there is no data. */
  averageCompletionDays: number | null
}

export interface TrashStats {
  total: number
  /** Latest `deletedAt` instant, when any task has one. */
  latestDeletedAt: string | undefined
  /** Trashed tasks that came from the archive. */
  fromArchive: number
}

function completionDays(task: Task): number | undefined {
  if (task.completedAt === undefined) return undefined
  const created = Date.parse(task.createdAt)
  const completed = Date.parse(task.completedAt)
  if (Number.isNaN(created) || Number.isNaN(completed) || completed < created) return undefined
  return (completed - created) / DAY_MS
}

/** Compute archive statistics for one snapshot. */
export function archiveStats(tasks: readonly Task[], now: Date): ArchiveStats {
  const archived = tasks.filter(task => task.phase === 'archive')
  const completed = archived.filter(task => task.archiveReason === 'completed')
  const cancelled = archived.length - completed.length
  const nowMs = now.getTime()
  const week = archived.filter(task => {
    if (task.completedAt === undefined) return false
    const stamp = Date.parse(task.completedAt)
    return !Number.isNaN(stamp) && nowMs - stamp <= 7 * DAY_MS
  }).length
  const durations: number[] = []
  for (const task of completed) {
    const days = completionDays(task)
    if (days !== undefined) durations.push(days)
  }
  const average = durations.length === 0
    ? null
    : Math.round((durations.reduce((sum, days) => sum + days, 0) / durations.length) * 10) / 10
  return {
    total: archived.length,
    completed: completed.length,
    cancelled,
    recentCompleted: week,
    completionRate: archived.length === 0 ? 0 : Math.round((completed.length / archived.length) * 100),
    averageCompletionDays: average,
  }
}

/** Compute trash statistics for one snapshot. */
export function trashStats(tasks: readonly Task[]): TrashStats {
  const trashed = tasks.filter(task => task.phase === 'trash')
  let latest: string | undefined
  for (const task of trashed) {
    if (task.deletedAt !== undefined && (latest === undefined || task.deletedAt > latest)) {
      latest = task.deletedAt
    }
  }
  return {
    total: trashed.length,
    latestDeletedAt: latest,
    fromArchive: trashed.filter(task => task.previousPhase === 'archive').length,
  }
}
