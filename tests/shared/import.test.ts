import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mergeImported } from '../../src/shared/import.ts'
import type { Task } from '../../src/shared/types.ts'

function task(id: string, revision: number, updatedAt: string, title = id): Task {
  return {
    id,
    title,
    notes: '',
    phase: 'board',
    done: false,
    order: 0,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt,
    revision,
  }
}

const A = 'a3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d'
const B = 'b3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d'
const C = 'c3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d'

test('merge adds missing tasks, takes newer revisions, and skips older ones', () => {
  const local = [task(A, 2, '2026-12-02T00:00:00.000Z', 'local A'), task(B, 1, '2026-12-01T00:00:00.000Z', 'local B')]
  const incoming = [
    task(A, 1, '2026-12-03T00:00:00.000Z', 'older A'),
    task(B, 2, '2026-11-01T00:00:00.000Z', 'newer B'),
    task(C, 1, '2026-12-03T00:00:00.000Z', 'new C'),
  ]
  const result = mergeImported(local, incoming, 'merge')
  assert.equal(result.added, 1)
  assert.equal(result.updated, 1)
  assert.equal(result.skipped, 1)
  assert.equal(result.tasks.find(entry => entry.id === A)?.title, 'local A')
  assert.equal(result.tasks.find(entry => entry.id === B)?.title, 'newer B')
  assert.ok(result.tasks.some(entry => entry.id === C))
})

test('replace uses the imported task list only', () => {
  const result = mergeImported([task(A, 1, '2026-12-01T00:00:00.000Z')], [task(C, 1, '2026-12-03T00:00:00.000Z')], 'replace')
  assert.equal(result.tasks.length, 1)
  assert.equal(result.tasks[0]?.id, C)
  assert.equal(result.added, 1)
})

test('merge never exceeds the task limit', () => {
  const local = Array.from({ length: 5000 }, (_, index) => task(
    `${String(index).padStart(8, '0')}-0000-4000-8000-000000000000`,
    1,
    '2026-12-01T00:00:00.000Z',
  ))
  const result = mergeImported(local.slice(0, 4999), [task('f3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d', 1, '2026-12-03T00:00:00.000Z')], 'merge')
  assert.equal(result.tasks.length, 5000)
})
