/** Command helpers for the page; kept separate so they are easy to unit test. */

import type { Command, Task } from '../shared/types.ts'

/** Archive restore uses `restore`; trash restore uses `undelete`. */
export function restoreCommand(task: Pick<Task, 'id' | 'revision'>, fromTrash: boolean): Command {
  return fromTrash
    ? { kind: 'undelete', id: task.id, baseRevision: task.revision }
    : { kind: 'restore', id: task.id, baseRevision: task.revision }
}

/** Reschedule a task from the Gantt. Both dates are explicit `YYYY-MM-DD` values. */
export function scheduleCommand(task: Pick<Task, 'id' | 'revision'>, startAt: string, dueAt: string): Command {
  return {
    kind: 'update',
    id: task.id,
    baseRevision: task.revision,
    patch: { startAt, dueAt },
  }
}

/** Build the full on-disk path label for a resolved data directory. */
export function dataFilePath(dataDir: string): string {
  if (dataDir.length === 0) return ''
  const base = dataDir.replace(/[\\/]+$/, '')
  const separator = base.includes('\\') ? '\\' : '/'
  return `${base}${separator}tasks.json`
}
