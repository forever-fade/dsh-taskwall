/** Calendar and Gantt helpers. All dates are local `YYYY-MM-DD` values. */

import { ISO_DATE_RE } from './limits.ts'
import type { Task } from './types.ts'

export interface DateParts {
  year: number
  month: number
  day: number
}

export function parseISODate(value: string): DateParts | undefined {
  if (!ISO_DATE_RE.test(value)) return undefined
  const year = Number(value.slice(0, 4))
  const month = Number(value.slice(5, 7))
  const day = Number(value.slice(8, 10))
  const stamp = Date.UTC(year, month - 1, day)
  const date = new Date(stamp)
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return undefined
  return { year, month, day }
}

export function isValidISODate(value: string): boolean {
  return parseISODate(value) !== undefined
}

export function isoToUtcMs(value: string): number | undefined {
  const parts = parseISODate(value)
  if (parts === undefined) return undefined
  return Date.UTC(parts.year, parts.month - 1, parts.day)
}

export function utcMsToISO(stamp: number): string {
  const date = new Date(stamp)
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${String(date.getUTCFullYear())}-${month}-${day}`
}

/** Local calendar date for a `Date` (the user's "today"). */
export function todayISO(now: Date): string {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${String(now.getFullYear())}-${month}-${day}`
}

/** Local calendar date for a UTC ISO timestamp (status badges). */
export function timestampToISODate(value: string): string | undefined {
  const stamp = Date.parse(value)
  if (Number.isNaN(stamp)) return undefined
  return todayISO(new Date(stamp))
}

/** 0 = Sunday … 6 = Saturday for a `YYYY-MM-DD` date. */
export function weekdayOfISO(value: string): number | undefined {
  const parts = parseISODate(value)
  if (parts === undefined) return undefined
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay()
}

/** Day-of-month number for a `YYYY-MM-DD` date. */
export function dayOfMonth(value: string): number | undefined {
  return parseISODate(value)?.day
}

export function addDaysISO(value: string, days: number): string {
  const stamp = isoToUtcMs(value)
  if (stamp === undefined) return value
  return utcMsToISO(stamp + days * 86_400_000)
}

export function diffDaysISO(from: string, to: string): number {
  const a = isoToUtcMs(from)
  const b = isoToUtcMs(to)
  if (a === undefined || b === undefined) return 0
  return Math.round((b - a) / 86_400_000)
}

export function compareISODate(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

/** `12/05` short label used by the sticky notes and the Gantt header. */
export function formatMonthDay(value: string): string {
  const parts = parseISODate(value)
  if (parts === undefined) return value
  return `${String(parts.month)}/${String(parts.day).padStart(2, '0')}`
}

/** Inclusive span of a task's dates; tasks without dates return undefined. */
export function taskSpan(task: Task): { start: string; end: string } | undefined {
  const start = task.startAt ?? task.dueAt
  const end = task.dueAt ?? task.startAt
  if (start === undefined || end === undefined) return undefined
  return start <= end ? { start, end } : { start: end, end: start }
}

export function isOverdue(task: Task, today: string): boolean {
  return task.dueAt !== undefined && task.dueAt < today
}

export interface TimelineWindow {
  start: string
  end: string
  days: number
}

/** Calculate a readable Gantt window covering the given tasks plus padding. */
export function timelineWindow(tasks: readonly Task[], today: string): TimelineWindow {
  let min: string | undefined
  let max: string | undefined
  const include = (value: string | undefined): void => {
    if (value === undefined) return
    if (min === undefined || value < min) min = value
    if (max === undefined || value > max) max = value
  }
  for (const task of tasks) {
    const span = taskSpan(task)
    if (span !== undefined) {
      include(span.start)
      include(span.end)
    }
    // Archive/trash markers may fall after the planned span; keep them visible.
    for (const instant of [task.completedAt, task.archivedAt, task.deletedAt]) {
      if (instant !== undefined) include(timestampToISODate(instant))
    }
  }
  const start = addDaysISO(min ?? today, -2)
  const end = addDaysISO(max ?? today, 5)
  const days = Math.max(7, Math.min(90, diffDaysISO(start, end) + 1))
  return { start, end: addDaysISO(start, days - 1), days }
}

export interface BarGeometry {
  /** 1-based index of the first covered day. */
  startDay: number
  /** Number of covered days. */
  spanDays: number
}

/**
 * Apply a whole-day drag to a span.
 * `start`/`end` resize one edge; `move` shifts both. The opposite edge never crosses the dragged one.
 */
export function dragSpan(
  span: { start: string; end: string },
  deltaDays: number,
  mode: 'move' | 'start' | 'end',
): { start: string; end: string } {
  if (mode === 'move') {
    return { start: addDaysISO(span.start, deltaDays), end: addDaysISO(span.end, deltaDays) }
  }
  if (mode === 'start') {
    const start = addDaysISO(span.start, deltaDays)
    return { start: start > span.end ? span.end : start, end: span.end }
  }
  const end = addDaysISO(span.end, deltaDays)
  return { start: span.start, end: end < span.start ? span.start : end }
}

export function barGeometry(task: Task, window: TimelineWindow): BarGeometry | undefined {
  const span = taskSpan(task)
  if (span === undefined) return undefined
  const startDay = Math.max(1, diffDaysISO(window.start, span.start) + 1)
  const endDay = Math.min(window.days, diffDaysISO(window.start, span.end) + 1)
  if (endDay < startDay) return undefined
  return { startDay, spanDays: endDay - startDay + 1 }
}
