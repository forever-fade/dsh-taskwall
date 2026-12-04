import assert from 'node:assert/strict'
import { test } from 'node:test'
import { emptyStore, applyCommand } from '../../src/shared/reducer.ts'
import type { Command, StoreFile } from '../../src/shared/types.ts'

const NOW = '2026-12-03T08:00:00.000Z'
const LATER = '2026-12-03T09:00:00.000Z'
const ID = 'b3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d'

function seed(): { state: StoreFile; taskId: string } {
  const created = applyCommand(emptyStore(NOW), {
    kind: 'create',
    id: ID,
    title: 'Write the report',
    notes: 'Collect numbers first',
    startAt: '2026-12-05',
    dueAt: '2026-12-12',
    color: 'blue',
  }, NOW)
  assert.equal(created.ok, true)
  if (!created.ok) throw new Error('seed failed')
  return { state: created.state, taskId: ID }
}

function task(state: StoreFile, id = ID) {
  return state.tasks.find(entry => entry.id === id)
}

test('create adds a board task with defaults', () => {
  const { state } = seed()
  const created = task(state)
  assert.ok(created)
  assert.equal(created.phase, 'board')
  assert.equal(created.done, false)
  assert.equal(created.revision, 1)
  assert.equal(created.order, 0)
  assert.equal(state.revision, 1)
  assert.equal(created.startAt, '2026-12-05')
  assert.equal(created.color, 'blue')
})

test('complete archives a task and restore returns it to the board', () => {
  const { state } = seed()
  const completed = applyCommand(state, { kind: 'complete', id: ID, baseRevision: 1 }, LATER)
  assert.equal(completed.ok, true)
  if (!completed.ok) return
  const archived = task(completed.state)
  assert.ok(archived)
  assert.equal(archived.phase, 'archive')
  assert.equal(archived.done, true)
  assert.equal(archived.archiveReason, 'completed')
  assert.equal(archived.completedAt, LATER)

  const restored = applyCommand(completed.state, { kind: 'restore', id: ID, baseRevision: 2 }, LATER)
  assert.equal(restored.ok, true)
  if (!restored.ok) return
  const board = task(restored.state)
  assert.ok(board)
  assert.equal(board.phase, 'board')
  assert.equal(board.done, false)
  assert.equal(board.completedAt, undefined)
  assert.equal(board.archivedAt, undefined)
})

test('archive with cancelled reason keeps done=false', () => {
  const { state } = seed()
  const archived = applyCommand(state, { kind: 'archive', id: ID, baseRevision: 1, reason: 'cancelled' }, LATER)
  assert.equal(archived.ok, true)
  if (!archived.ok) return
  const entry = task(archived.state)
  assert.ok(entry)
  assert.equal(entry.phase, 'archive')
  assert.equal(entry.done, false)
  assert.equal(entry.archiveReason, 'cancelled')
})

test('trash from archive remembers the previous phase and undelete restores it', () => {
  const { state } = seed()
  const completed = applyCommand(state, { kind: 'complete', id: ID, baseRevision: 1 }, LATER)
  assert.equal(completed.ok, true)
  if (!completed.ok) return
  const trashed = applyCommand(completed.state, { kind: 'trash', id: ID, baseRevision: 2 }, LATER)
  assert.equal(trashed.ok, true)
  if (!trashed.ok) return
  const inTrash = task(trashed.state)
  assert.ok(inTrash)
  assert.equal(inTrash.phase, 'trash')
  assert.equal(inTrash.previousPhase, 'archive')
  assert.equal(inTrash.deletedAt, LATER)

  const restored = applyCommand(trashed.state, { kind: 'undelete', id: ID, baseRevision: 3 }, LATER)
  assert.equal(restored.ok, true)
  if (!restored.ok) return
  const archived = task(restored.state)
  assert.ok(archived)
  assert.equal(archived.phase, 'archive')
  assert.equal(archived.archiveReason, 'completed')
  assert.equal(archived.deletedAt, undefined)
})

test('update patch can clear optional dates and color', () => {
  const { state } = seed()
  const updated = applyCommand(state, {
    kind: 'update',
    id: ID,
    baseRevision: 1,
    patch: { title: 'Renamed', startAt: null, dueAt: null, color: null },
  }, LATER)
  assert.equal(updated.ok, true)
  if (!updated.ok) return
  const entry = task(updated.state)
  assert.ok(entry)
  assert.equal(entry.title, 'Renamed')
  assert.equal(entry.startAt, undefined)
  assert.equal(entry.dueAt, undefined)
  assert.equal(entry.color, undefined)
  assert.equal(entry.revision, 2)
})

test('a stale baseRevision reports a conflict with the current task', () => {
  const { state } = seed()
  const completed = applyCommand(state, { kind: 'complete', id: ID, baseRevision: 1 }, LATER)
  assert.equal(completed.ok, true)
  if (!completed.ok) return
  const stale = applyCommand(completed.state, { kind: 'complete', id: ID, baseRevision: 1 }, LATER)
  assert.equal(stale.ok, false)
  if (stale.ok) return
  assert.equal(stale.error.code, 'taskwall/conflict')
  assert.ok(stale.error.details?.task)
})

test('purge removes a trashed task permanently', () => {
  const { state } = seed()
  const trashed = applyCommand(state, { kind: 'trash', id: ID, baseRevision: 1 }, LATER)
  assert.equal(trashed.ok, true)
  if (!trashed.ok) return
  const purged = applyCommand(trashed.state, { kind: 'purge', id: ID, baseRevision: 2 }, LATER)
  assert.equal(purged.ok, true)
  if (!purged.ok) return
  assert.equal(purged.state.tasks.length, 0)
})

test('emptyTrash requires the container revision and removes only trashed tasks', () => {
  const { state } = seed()
  const trashed = applyCommand(state, { kind: 'trash', id: ID, baseRevision: 1 }, LATER)
  assert.equal(trashed.ok, true)
  if (!trashed.ok) return
  const wrong = applyCommand(trashed.state, { kind: 'emptyTrash', baseRevision: 0 }, LATER)
  assert.equal(wrong.ok, false)
  if (wrong.ok) return
  assert.equal(wrong.error.code, 'taskwall/conflict')
  const emptied = applyCommand(trashed.state, { kind: 'emptyTrash', baseRevision: trashed.state.revision }, LATER)
  assert.equal(emptied.ok, true)
  if (!emptied.ok) return
  assert.equal(emptied.state.tasks.length, 0)
})

test('changing a task with an invalid date range fails validation in the reducer', () => {
  const state = emptyStore(NOW)
  const result: Command = {
    kind: 'create',
    id: ID,
    title: 'x',
    startAt: '2026-12-10',
    dueAt: '2026-12-01',
  }
  const created = applyCommand(state, result, NOW)
  assert.equal(created.ok, false)
  if (created.ok) return
  assert.equal(created.error.code, 'taskwall/invalid-input')
})

test('a no-op update returns the same store reference', () => {
  const { state } = seed()
  const updated = applyCommand(state, {
    kind: 'update',
    id: ID,
    baseRevision: 1,
    patch: { title: 'Write the report' },
  }, LATER)
  assert.equal(updated.ok, true)
  if (!updated.ok) return
  assert.equal(updated.state, state)
  assert.deepEqual(updated.changed, [])
})

test('archive with completed reason records completedAt', () => {
  const { state } = seed()
  const archived = applyCommand(state, { kind: 'archive', id: ID, baseRevision: 1, reason: 'completed' }, LATER)
  assert.equal(archived.ok, true)
  if (!archived.ok) return
  const entry = task(archived.state)
  assert.ok(entry)
  assert.equal(entry.done, true)
  assert.equal(entry.completedAt, LATER)
  assert.equal(entry.archiveReason, 'completed')
})

test('commands reject a wrong phase', () => {
  const { state } = seed()
  const archived = applyCommand(state, { kind: 'archive', id: ID, baseRevision: 1, reason: 'cancelled' }, LATER)
  assert.equal(archived.ok, true)
  if (!archived.ok) return
  const completed = applyCommand(archived.state, { kind: 'complete', id: ID, baseRevision: 2 }, LATER)
  assert.equal(completed.ok, false)
  const restored = applyCommand(state, { kind: 'restore', id: ID, baseRevision: 1 }, LATER)
  assert.equal(restored.ok, false)
})

test('reorder rewrites board order for the listed ids', () => {
  const first = applyCommand(emptyStore(NOW), { kind: 'create', id: ID, title: 'A' }, NOW)
  assert.equal(first.ok, true)
  if (!first.ok) return
  const secondId = 'c3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d'
  const second = applyCommand(first.state, { kind: 'create', id: secondId, title: 'B' }, NOW)
  assert.equal(second.ok, true)
  if (!second.ok) return
  const reordered = applyCommand(second.state, { kind: 'reorder', ids: [secondId, ID], baseRevision: second.state.revision }, LATER)
  assert.equal(reordered.ok, true)
  if (!reordered.ok) return
  assert.equal(reordered.state.tasks.find(entry => entry.id === secondId)?.order, 0)
  assert.equal(reordered.state.tasks.find(entry => entry.id === ID)?.order, 1)
})
