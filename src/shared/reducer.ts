/** Pure task state machine. Both Host (authoritative) and Client (optimistic) call this. */

import { failed, taskwallError } from './errors.ts'
import { APP_MARKER, MAX_TASKS, SCHEMA_VERSION } from './limits.ts'
import type {
  Command,
  CommandResult,
  StoreFile,
  Task,
  TaskPatch,
  TaskwallError,
} from './types.ts'

/** Create the empty, valid store file. */
export function emptyStore(now: string): StoreFile {
  return {
    schemaVersion: SCHEMA_VERSION,
    app: APP_MARKER,
    revision: 0,
    updatedAt: now,
    tasks: [],
  }
}

function cloneStore(state: StoreFile, tasks: Task[], now: string): StoreFile {
  return { ...state, revision: state.revision + 1, updatedAt: now, tasks }
}

function indexOfTask(tasks: readonly Task[], id: string): number {
  return tasks.findIndex(task => task.id === id)
}

function notFound(id: string): CommandResult {
  return failed('taskwall/not-found', `Task ${id} was not found.`)
}

function conflict(task: Task): CommandResult {
  return failed('taskwall/conflict', 'The task was changed elsewhere.', { task })
}

function containerConflict(revision: number): CommandResult {
  return failed('taskwall/conflict', 'The task list was changed elsewhere.', { revision })
}

function replaceTask(tasks: readonly Task[], index: number, task: Task): Task[] {
  const next = [...tasks]
  next[index] = task
  return next
}

function withRevision(task: Task, now: string): Task {
  return { ...task, updatedAt: now, revision: task.revision + 1 }
}

function baseTask(now: string): Pick<Task, 'createdAt' | 'updatedAt' | 'revision' | 'done' | 'notes' | 'order'> {
  return { createdAt: now, updatedAt: now, revision: 1, done: false, notes: '', order: 0 }
}

function nextOrder(tasks: readonly Task[]): number {
  let max = -1
  for (const task of tasks) {
    if (task.phase === 'board' && task.order > max) max = task.order
  }
  return max + 1
}

function applyPatch(task: Task, patch: TaskPatch): Task {
  const next: Task = { ...task }
  if (patch.title !== undefined) next.title = patch.title
  if (patch.notes !== undefined) next.notes = patch.notes
  if (patch.startAt !== undefined) {
    if (patch.startAt === null) delete next.startAt
    else next.startAt = patch.startAt
  }
  if (patch.dueAt !== undefined) {
    if (patch.dueAt === null) delete next.dueAt
    else next.dueAt = patch.dueAt
  }
  if (patch.color !== undefined) {
    if (patch.color === null) delete next.color
    else next.color = patch.color
  }
  return next
}

function commandDateError(startAt: string | undefined, dueAt: string | undefined): TaskwallError | undefined {
  if (startAt !== undefined && dueAt !== undefined && dueAt < startAt) {
    return taskwallError('taskwall/invalid-input', 'dueAt must not be earlier than startAt')
  }
  return undefined
}

function patchChangesTask(task: Task, patch: TaskPatch): boolean {
  return (patch.title !== undefined && patch.title !== task.title)
    || (patch.notes !== undefined && patch.notes !== task.notes)
    || (patch.startAt !== undefined && (patch.startAt ?? undefined) !== task.startAt)
    || (patch.dueAt !== undefined && (patch.dueAt ?? undefined) !== task.dueAt)
    || (patch.color !== undefined && (patch.color ?? undefined) !== task.color)
}

/**
 * Apply one already-validated command to a store snapshot.
 * @param state - Current authoritative or optimistic store.
 * @param command - Validated command.
 * @param now - Injected UTC ISO timestamp.
 * @returns The next store or a structured failure; unchanged commands return the same state reference.
 */
export function applyCommand(state: StoreFile, command: Command, now: string): CommandResult {
  const tasks = state.tasks

  switch (command.kind) {
    case 'create': {
      if (tasks.length >= MAX_TASKS) {
        return failed('taskwall/invalid-input', `At most ${String(MAX_TASKS)} tasks are supported.`)
      }
      if (indexOfTask(tasks, command.id) !== -1) {
        return failed('taskwall/invalid-input', 'A task with this id already exists.')
      }
      const dateError = commandDateError(command.startAt, command.dueAt)
      if (dateError !== undefined) return { ok: false, error: dateError }
      const task: Task = {
        ...baseTask(now),
        id: command.id,
        title: command.title,
        phase: 'board',
        done: false,
        order: nextOrder(tasks),
      }
      if (command.notes !== undefined) task.notes = command.notes
      if (command.startAt !== undefined) task.startAt = command.startAt
      if (command.dueAt !== undefined) task.dueAt = command.dueAt
      if (command.color !== undefined) task.color = command.color
      return { ok: true, state: cloneStore(state, [...tasks, task], now), changed: [task.id] }
    }
    case 'update': {
      const index = indexOfTask(tasks, command.id)
      if (index === -1) return notFound(command.id)
      const current = tasks[index]
      if (current === undefined) return notFound(command.id)
      if (current.revision !== command.baseRevision) return conflict(current)
      if (current.phase === 'trash') {
        return failed('taskwall/invalid-input', 'A task in the trash cannot be edited.')
      }
      if (!patchChangesTask(current, command.patch)) {
        return { ok: true, state, changed: [] }
      }
      const next = applyPatch(current, command.patch)
      const dateError = commandDateError(next.startAt, next.dueAt)
      if (dateError !== undefined) return { ok: false, error: dateError }
      return { ok: true, state: cloneStore(state, replaceTask(tasks, index, withRevision(next, now)), now), changed: [current.id] }
    }
    case 'complete': {
      const index = indexOfTask(tasks, command.id)
      if (index === -1) return notFound(command.id)
      const current = tasks[index]
      if (current === undefined) return notFound(command.id)
      if (current.revision !== command.baseRevision) return conflict(current)
      if (current.phase !== 'board') {
        return failed('taskwall/invalid-input', 'Only a task on the board can be completed.')
      }
      const next: Task = {
        ...withRevision(current, now),
        done: true,
        phase: 'archive',
        completedAt: now,
        archivedAt: now,
        archiveReason: 'completed',
      }
      return { ok: true, state: cloneStore(state, replaceTask(tasks, index, next), now), changed: [current.id] }
    }
    case 'archive': {
      const index = indexOfTask(tasks, command.id)
      if (index === -1) return notFound(command.id)
      const current = tasks[index]
      if (current === undefined) return notFound(command.id)
      if (current.revision !== command.baseRevision) return conflict(current)
      if (current.phase !== 'board') {
        return failed('taskwall/invalid-input', 'Only a task on the board can be archived.')
      }
      const next: Task = {
        ...withRevision(current, now),
        phase: 'archive',
        done: command.reason === 'completed',
        archivedAt: now,
        archiveReason: command.reason,
      }
      if (command.reason === 'completed') next.completedAt = now
      return { ok: true, state: cloneStore(state, replaceTask(tasks, index, next), now), changed: [current.id] }
    }
    case 'restore': {
      const index = indexOfTask(tasks, command.id)
      if (index === -1) return notFound(command.id)
      const current = tasks[index]
      if (current === undefined) return notFound(command.id)
      if (current.revision !== command.baseRevision) return conflict(current)
      if (current.phase !== 'archive') {
        return failed('taskwall/invalid-input', 'Only an archived task can be restored.')
      }
      const next: Task = { ...current, done: false, phase: 'board', order: nextOrder(tasks), updatedAt: now, revision: current.revision + 1 }
      delete next.completedAt
      delete next.archivedAt
      delete next.archiveReason
      return { ok: true, state: cloneStore(state, replaceTask(tasks, index, next), now), changed: [current.id] }
    }
    case 'trash': {
      const index = indexOfTask(tasks, command.id)
      if (index === -1) return notFound(command.id)
      const current = tasks[index]
      if (current === undefined) return notFound(command.id)
      if (current.revision !== command.baseRevision) return conflict(current)
      if (current.phase === 'trash') {
        return failed('taskwall/invalid-input', 'The task is already in the trash.')
      }
      const next: Task = {
        ...withRevision(current, now),
        phase: 'trash',
        deletedAt: now,
        previousPhase: current.phase,
      }
      return { ok: true, state: cloneStore(state, replaceTask(tasks, index, next), now), changed: [current.id] }
    }
    case 'undelete': {
      const index = indexOfTask(tasks, command.id)
      if (index === -1) return notFound(command.id)
      const current = tasks[index]
      if (current === undefined) return notFound(command.id)
      if (current.revision !== command.baseRevision) return conflict(current)
      if (current.phase !== 'trash') {
        return failed('taskwall/invalid-input', 'The task is not in the trash.')
      }
      const target = current.previousPhase ?? 'board'
      const next: Task = { ...current, phase: target, updatedAt: now, revision: current.revision + 1 }
      delete next.deletedAt
      delete next.previousPhase
      if (target === 'board') {
        next.done = false
        next.order = nextOrder(tasks)
        delete next.completedAt
        delete next.archivedAt
        delete next.archiveReason
      }
      return { ok: true, state: cloneStore(state, replaceTask(tasks, index, next), now), changed: [current.id] }
    }
    case 'purge': {
      const index = indexOfTask(tasks, command.id)
      if (index === -1) return notFound(command.id)
      const current = tasks[index]
      if (current === undefined) return notFound(command.id)
      if (current.revision !== command.baseRevision) return conflict(current)
      if (current.phase !== 'trash') {
        return failed('taskwall/invalid-input', 'Only a task in the trash can be purged.')
      }
      const nextTasks = tasks.filter(task => task.id !== current.id)
      return { ok: true, state: cloneStore(state, nextTasks, now), changed: [current.id] }
    }
    case 'emptyTrash': {
      if (state.revision !== command.baseRevision) return containerConflict(state.revision)
      const removed = tasks.filter(task => task.phase === 'trash').map(task => task.id)
      if (removed.length === 0) return { ok: true, state, changed: [] }
      const nextTasks = tasks.filter(task => task.phase !== 'trash')
      return { ok: true, state: cloneStore(state, nextTasks, now), changed: removed }
    }
    case 'reorder': {
      if (state.revision !== command.baseRevision) return containerConflict(state.revision)
      const positions = new Map<string, number>()
      command.ids.forEach((id, index) => { positions.set(id, index) })
      const changed: string[] = []
      const nextTasks = tasks.map(task => {
        if (task.phase !== 'board') return task
        const order = positions.get(task.id)
        if (order === undefined || order === task.order) return task
        changed.push(task.id)
        return { ...task, order, updatedAt: now, revision: task.revision + 1 }
      })
      if (changed.length === 0) return { ok: true, state, changed: [] }
      return { ok: true, state: cloneStore(state, nextTasks, now), changed }
    }
    default: {
      const exhaustive: never = command
      return failed('taskwall/invalid-input', `Unsupported command ${JSON.stringify(exhaustive)}`)
    }
  }
}

