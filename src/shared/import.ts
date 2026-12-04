/** Task-only import merge used by both the Host and tests. */

import { MAX_TASKS } from './limits.ts'
import type { Task } from './types.ts'

export type ImportMode = 'merge' | 'replace'

export interface ImportSummary {
  tasks: Task[]
  added: number
  updated: number
  skipped: number
}

function newer(incoming: Task, existing: Task): boolean {
  if (incoming.revision !== existing.revision) return incoming.revision > existing.revision
  return incoming.updatedAt > existing.updatedAt
}

/**
 * Merge imported tasks into the local snapshot.
 * - `merge` keeps local-only tasks and takes the newer revision per id;
 * - `replace` uses the imported list as the complete task set.
 * The task limit is enforced on the result.
 */
export function mergeImported(local: readonly Task[], incoming: readonly Task[], mode: ImportMode): ImportSummary {
  if (mode === 'replace') {
    const tasks = incoming.slice(0, MAX_TASKS)
    return { tasks: [...tasks], added: tasks.length, updated: 0, skipped: Math.max(0, incoming.length - tasks.length) }
  }

  const tasks = [...local]
  const index = new Map<string, number>()
  tasks.forEach((task, position) => index.set(task.id, position))
  let added = 0
  let updated = 0
  let skipped = 0
  for (const task of incoming) {
    const position = index.get(task.id)
    if (position === undefined) {
      if (tasks.length >= MAX_TASKS) {
        skipped += 1
        continue
      }
      index.set(task.id, tasks.length)
      tasks.push(task)
      added += 1
      continue
    }
    const existing = tasks[position]
    if (existing !== undefined && newer(task, existing)) {
      tasks[position] = task
      updated += 1
    } else {
      skipped += 1
    }
  }
  return { tasks, added, updated, skipped }
}
