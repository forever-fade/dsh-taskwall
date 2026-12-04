import assert from 'node:assert/strict'
import { test } from 'node:test'
import { archiveStats, trashStats } from '../../src/shared/stats.ts'
import type { Task } from '../../src/shared/types.ts'

const ID = 'b3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d'

function task(overrides: Partial<Task>): Task {
  return {
    id: ID,
    title: 'Task',
    notes: '',
    phase: 'board',
    done: false,
    order: 0,
    createdAt: '2026-11-20T00:00:00.000Z',
    updatedAt: '2026-11-20T00:00:00.000Z',
    revision: 1,
    ...overrides,
  }
}

test('archive stats count completions, cancellations, recent work and average time', () => {
  const now = new Date('2026-12-03T00:00:00.000Z')
  const tasks = [
    task({ phase: 'archive', archiveReason: 'completed', completedAt: '2026-12-01T00:00:00.000Z', archivedAt: '2026-12-01T00:00:00.000Z' }),
    task({ phase: 'archive', archiveReason: 'completed', completedAt: '2026-11-01T00:00:00.000Z', archivedAt: '2026-11-01T00:00:00.000Z' }),
    task({ phase: 'archive', archiveReason: 'cancelled', archivedAt: '2026-11-30T00:00:00.000Z' }),
    task({ phase: 'board' }),
  ]
  const stats = archiveStats(tasks, now)
  assert.equal(stats.total, 3)
  assert.equal(stats.completed, 2)
  assert.equal(stats.cancelled, 1)
  assert.equal(stats.recentCompleted, 1)
  assert.equal(stats.completionRate, 67)
  assert.ok(stats.averageCompletionDays !== null)
})

test('archive stats handle an empty archive', () => {
  const stats = archiveStats([task({})], new Date('2026-12-03T00:00:00.000Z'))
  assert.equal(stats.total, 0)
  assert.equal(stats.completionRate, 0)
  assert.equal(stats.averageCompletionDays, null)
})

test('trash stats report the latest deletion and archive origin', () => {
  const stats = trashStats([
    task({ phase: 'trash', deletedAt: '2026-11-01T00:00:00.000Z', previousPhase: 'board' }),
    task({ phase: 'trash', deletedAt: '2026-12-02T00:00:00.000Z', previousPhase: 'archive' }),
    task({ phase: 'board' }),
  ])
  assert.equal(stats.total, 2)
  assert.equal(stats.latestDeletedAt, '2026-12-02T00:00:00.000Z')
  assert.equal(stats.fromArchive, 1)
})
