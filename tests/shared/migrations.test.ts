import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseStore } from '../../src/shared/migrations.ts'

const NOW = '2026-12-03T08:00:00.000Z'
const ID = 'b3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d'

function store(tasks: unknown[], extra: Record<string, unknown> = {}): unknown {
  return { app: 'dsh-taskwall', schemaVersion: 1, revision: 1, updatedAt: NOW, tasks, ...extra }
}

test('rejects a foreign file without the app marker', () => {
  const result = parseStore({ schemaVersion: 1, tasks: [] }, NOW)
  assert.equal(result.ok, false)
  if (result.ok) return
  assert.equal(result.error.code, 'taskwall/invalid-input')
})

test('rejects a newer schema version with unsupported-version', () => {
  const result = parseStore(store([], { schemaVersion: 99 }), NOW)
  assert.equal(result.ok, false)
  if (result.ok) return
  assert.equal(result.error.code, 'taskwall/unsupported-version')
})

test('repairs missing defaults, drops invalid dates and truncates long notes', () => {
  const result = parseStore(store([
    { id: ID, title: '  ', phase: 'board' },
    {
      id: 'c3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
      title: 'Valid',
      phase: 'board',
      startAt: '2026-02-31',
      dueAt: '2026-12-31',
      notes: 'x'.repeat(6000),
    },
    { id: 'd3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d', title: 'Dup', phase: 'board' },
    { id: 'd3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d', title: 'Dup again', phase: 'board' },
  ]), NOW)
  assert.equal(result.ok, true)
  if (!result.ok) return
  assert.equal(result.state.tasks.length, 2)
  assert.ok(result.warnings.length >= 2)
  const valid = result.state.tasks.find(entry => entry.title === 'Valid')
  assert.ok(valid)
  assert.equal(valid.startAt, undefined)
  assert.equal(valid.dueAt, '2026-12-31')
  assert.equal(valid.notes.length, 5000)
})

test('repairs phase consistency for archive and trash records', () => {
  const result = parseStore(store([
    { id: ID, title: 'Archived', phase: 'archive', done: true },
  ]), NOW)
  assert.equal(result.ok, true)
  if (!result.ok) return
  const task = result.state.tasks[0]
  assert.equal(task?.phase, 'archive')
  assert.equal(task?.archivedAt, NOW)
  assert.equal(task?.archiveReason, 'completed')
  assert.equal(task?.completedAt, NOW)
})
