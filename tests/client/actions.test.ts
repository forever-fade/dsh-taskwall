import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dataFilePath, restoreCommand, scheduleCommand } from '../../src/client/actions.ts'

const TASK = { id: 'b3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d', revision: 3 }

test('trash restore uses undelete, archive restore uses restore', () => {
  assert.deepEqual(restoreCommand(TASK, true), {
    kind: 'undelete',
    id: TASK.id,
    baseRevision: 3,
  })
  assert.deepEqual(restoreCommand(TASK, false), {
    kind: 'restore',
    id: TASK.id,
    baseRevision: 3,
  })
})

test('the displayed data file path uses the directory separator', () => {
  assert.equal(dataFilePath('C:\\Users\\me\\.dsh\\taskwall'), 'C:\\Users\\me\\.dsh\\taskwall\\tasks.json')
  assert.equal(dataFilePath('/home/me/.dsh/taskwall/'), '/home/me/.dsh/taskwall/tasks.json')
  assert.equal(dataFilePath(''), '')
})

test('rescheduling builds an update command with a stale-safe revision', () => {
  assert.deepEqual(scheduleCommand(TASK, '2026-12-10', '2026-12-14'), {
    kind: 'update',
    id: TASK.id,
    baseRevision: 3,
    patch: { startAt: '2026-12-10', dueAt: '2026-12-14' },
  })
})
