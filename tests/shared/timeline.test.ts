import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  addDaysISO,
  barGeometry,
  dayOfMonth,
  diffDaysISO,
  dragSpan,
  isValidISODate,
  taskSpan,
  timelineWindow,
  todayISO,
  weekdayOfISO,
} from '../../src/shared/timeline.ts'
import type { Task } from '../../src/shared/types.ts'

function task(overrides: Partial<Task>): Task {
  return {
    id: 'b3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
    title: 'Task',
    notes: '',
    phase: 'board',
    done: false,
    order: 0,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    revision: 1,
    ...overrides,
  }
}

test('date parsing rejects impossible calendar dates', () => {
  assert.equal(isValidISODate('2026-12-03'), true)
  assert.equal(isValidISODate('2026-02-29'), false)
  assert.equal(isValidISODate('2026-13-01'), false)
  assert.equal(isValidISODate('12/03/2026'), false)
})

test('addDaysISO and diffDaysISO cross month boundaries', () => {
  assert.equal(addDaysISO('2026-01-31', 1), '2026-02-01')
  assert.equal(addDaysISO('2026-12-31', 1), '2027-01-01')
  assert.equal(diffDaysISO('2026-01-01', '2026-01-31'), 30)
})

test('todayISO uses local calendar date', () => {
  const local = new Date(2026, 11, 3, 23, 30)
  assert.equal(todayISO(local), '2026-12-03')
})

test('taskSpan normalizes inverted dates and skips undated tasks', () => {
  const span = taskSpan(task({ startAt: '2026-12-10', dueAt: '2026-12-05' }))
  assert.deepEqual(span, { start: '2026-12-05', end: '2026-12-10' })
  assert.equal(taskSpan(task({})), undefined)
})

test('timelineWindow covers dated tasks with padding and stays bounded', () => {
  const window = timelineWindow([task({ startAt: '2026-12-05', dueAt: '2026-12-10' })], '2026-12-03')
  assert.ok(window.start <= '2026-12-03')
  assert.ok(window.end >= '2026-12-10')
  assert.ok(window.days >= 7 && window.days <= 90)
})

test('barGeometry maps a task into the window', () => {
  const window = timelineWindow([task({ startAt: '2026-12-05', dueAt: '2026-12-10' })], '2026-12-03')
  const geometry = barGeometry(task({ startAt: '2026-12-05', dueAt: '2026-12-10' }), window)
  assert.ok(geometry)
  if (geometry === undefined) return
  assert.ok(geometry.startDay >= 1)
  assert.ok(geometry.startDay + geometry.spanDays - 1 <= window.days)
  assert.equal(geometry.spanDays, 6)
})

test('dragSpan moves, resizes, and never crosses edges', () => {
  const span = { start: '2026-12-05', end: '2026-12-10' }
  assert.deepEqual(dragSpan(span, 2, 'move'), { start: '2026-12-07', end: '2026-12-12' })
  assert.deepEqual(dragSpan(span, -2, 'start'), { start: '2026-12-03', end: '2026-12-10' })
  assert.deepEqual(dragSpan(span, 2, 'end'), { start: '2026-12-05', end: '2026-12-12' })
  assert.deepEqual(dragSpan(span, 99, 'start'), { start: '2026-12-10', end: '2026-12-10' })
  assert.deepEqual(dragSpan(span, -99, 'end'), { start: '2026-12-05', end: '2026-12-05' })
})

test('weekday and day-of-month helpers read local calendar dates', () => {
  assert.equal(weekdayOfISO('2026-12-07'), 1)
  assert.equal(weekdayOfISO('2026-12-06'), 0)
  assert.equal(dayOfMonth('2026-12-07'), 7)
  assert.equal(weekdayOfISO('nope'), undefined)
})

test('the timeline window includes archive/trash status instants', () => {
  const window = timelineWindow([
    task({
      startAt: '2026-12-01',
      dueAt: '2026-12-05',
      completedAt: '2026-12-20T00:00:00.000Z',
      archivedAt: '2026-12-20T00:00:00.000Z',
      archiveReason: 'completed',
    }),
  ], '2026-12-03')
  assert.ok(window.end >= '2026-12-20')
})
