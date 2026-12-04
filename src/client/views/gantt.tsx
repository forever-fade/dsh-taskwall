/** Interactive Gantt: drag a bar to reschedule, click to edit, markers for completion/deletion. */

import * as React from 'react'
import {
  addDaysISO,
  barGeometry,
  dayOfMonth,
  diffDaysISO,
  dragSpan,
  formatMonthDay,
  isOverdue,
  taskSpan,
  timelineWindow,
  timestampToISODate,
  weekdayOfISO,
} from '../../shared/timeline.ts'
import type { Task } from '../../shared/types.ts'
import type { Translate } from '../dsh.ts'
import type { GanttScale } from '../prefs.ts'

export type GanttRegion = 'board' | 'archive' | 'trash'

export interface GanttProps {
  tasks: readonly Task[]
  region: GanttRegion
  today: string
  scale: GanttScale
  onScaleChange: (scale: GanttScale) => void
  t: Translate
  onOpen: (task: Task) => void
  onSchedule: (task: Task, startAt: string, dueAt: string) => void
}

type DragMode = 'move' | 'start' | 'end'

interface DragSession {
  task: Task
  mode: DragMode
  startX: number
  dayWidth: number
  startISO: string
  endISO: string
  moved: boolean
}

interface PreviewState {
  taskId: string
  startISO: string
  endISO: string
}

interface GanttRow {
  task: Task
  startDay: number
  spanDays: number
}

function buildRows(tasks: readonly Task[], timeline: ReturnType<typeof timelineWindow>): GanttRow[] {
  const rows: GanttRow[] = []
  for (const task of tasks) {
    const geometry = barGeometry(task, timeline)
    if (geometry !== undefined) rows.push({ task, ...geometry })
  }
  return rows
}

function markerFor(task: Task, timeline: ReturnType<typeof timelineWindow>): { kind: 'completed' | 'cancelled' | 'deleted'; day: number } | undefined {
  let instant: string | undefined
  let kind: 'completed' | 'cancelled' | 'deleted' | undefined
  if (task.phase === 'archive' && task.archivedAt !== undefined) {
    instant = task.archivedAt
    kind = task.archiveReason === 'cancelled' ? 'cancelled' : 'completed'
  } else if (task.phase === 'trash' && task.deletedAt !== undefined) {
    instant = task.deletedAt
    kind = 'deleted'
  }
  if (instant === undefined || kind === undefined) return undefined
  const date = timestampToISODate(instant)
  if (date === undefined) return undefined
  const day = diffDaysISO(timeline.start, date) + 1
  return day >= 1 && day <= timeline.days ? { kind, day } : undefined
}

/** Render the Gantt view. Board tasks are draggable; archive/trash tasks are read-only. */
export function GanttBoard({ tasks, region, today, scale, onScaleChange, t, onOpen, onSchedule }: GanttProps): React.ReactElement {
  const [preview, setPreview] = React.useState<PreviewState | null>(null)
  const dragRef = React.useRef<DragSession | null>(null)
  const previewRef = React.useRef<PreviewState | null>(null)
  const listenersRef = React.useRef<{ move: (event: PointerEvent) => void; up: () => void } | null>(null)
  const suppressClickRef = React.useRef(false)
  const editableRegion = region === 'board'
  const readonlyHint = region === 'archive'
    ? t('gantt.readonlyArchive')
    : region === 'trash'
      ? t('gantt.readonlyTrash')
      : t('gantt.dragHint')

  const removeListeners = (): void => {
    const listeners = listenersRef.current
    if (listeners === null) return
    window.removeEventListener('pointermove', listeners.move)
    window.removeEventListener('pointerup', listeners.up)
    window.removeEventListener('pointercancel', listeners.up)
    listenersRef.current = null
  }

  React.useEffect(() => () => { removeListeners() }, [])

  const dated = tasks.filter(task => taskSpan(task) !== undefined)
  if (dated.length === 0) {
    return React.createElement('section', { className: 'tw-gantt' },
      React.createElement('div', { className: 'tw-gantt-head' },
        React.createElement('h3', null, t('gantt.title')),
        React.createElement('p', null, readonlyHint)),
      React.createElement('div', { className: 'tw-gantt-empty' }, t('gantt.empty')),
      tasks.length > 0
        ? React.createElement('div', { className: 'tw-gantt-unscheduled' },
          React.createElement('span', null,
            editableRegion
              ? `${t('gantt.unscheduled')} ${String(tasks.length)} · ${t('gantt.unscheduledHint')}`
              : `${t('gantt.unscheduled')} ${String(tasks.length)}`),
          ...tasks.map(task => React.createElement('button', {
            key: task.id,
            type: 'button',
            className: 'tw-gantt-chip',
            disabled: task.phase === 'trash',
            onClick: () => { onOpen(task) },
          }, task.title)))
        : null)
  }

  const timeline = timelineWindow(dated, today)
  const rows = buildRows(tasks, timeline)
  const days = Array.from({ length: timeline.days }, (_, index) => addDaysISO(timeline.start, index))
  const todayDay = diffDaysISO(timeline.start, today) + 1
  const showToday = todayDay >= 1 && todayDay <= timeline.days
  const unscheduled = tasks.filter(task => taskSpan(task) === undefined)
  const minDayWidth = scale === 'day' ? 28 : scale === 'week' ? 18 : 10
  const gridStep = scale === 'day' ? 1 : scale === 'week' ? 7 : 30
  const bodyMinWidth = 200 + timeline.days * minDayWidth
  const trackStyle = (daysCount: number): React.CSSProperties => ({
    '--tw-gantt-days': String(daysCount),
    backgroundSize: `${String((100 * gridStep) / daysCount)}% 100%`,
  } as React.CSSProperties)

  const labelForDay = (iso: string, index: number): string | undefined => {
    if (index === 0) return formatMonthDay(iso)
    if (scale === 'day') return formatMonthDay(iso)
    if (scale === 'week') return weekdayOfISO(iso) === 1 ? formatMonthDay(iso) : undefined
    return dayOfMonth(iso) === 1 ? formatMonthDay(iso) : undefined
  }

  const previewGeometry = (task: Task): { left: string; width: string } => {
    const span = (preview !== null && preview.taskId === task.id)
      ? preview
      : { startISO: task.startAt ?? task.dueAt ?? '', endISO: task.dueAt ?? task.startAt ?? '' }
    const startDay = diffDaysISO(timeline.start, span.startISO) + 1
    const endDay = Math.max(startDay, diffDaysISO(timeline.start, span.endISO) + 1)
    return {
      left: `${String(((startDay - 1) / timeline.days) * 100)}%`,
      width: `${String(((endDay - startDay + 1) / timeline.days) * 100)}%`,
    }
  }

  const finishDrag = (): void => {
    removeListeners()
    const session = dragRef.current
    dragRef.current = null
    const current = previewRef.current
    previewRef.current = null
    setPreview(null)
    if (session === null || current === null) return
    if (session.moved && (current.startISO !== session.startISO || current.endISO !== session.endISO)) {
      suppressClickRef.current = true
      onSchedule(session.task, current.startISO, current.endISO)
    }
  }

  const beginDrag = (event: React.PointerEvent, task: Task, mode: DragMode): void => {
    if (!editableRegion || task.phase !== 'board') return
    const span = taskSpan(task)
    if (span === undefined) return
    const track = (event.currentTarget as HTMLElement).closest('.tw-gantt-track')
    const width = track instanceof HTMLElement ? track.getBoundingClientRect().width : 0
    if (width <= 0) return
    // Keep the compatibility click event intact: canceling pointerdown can suppress click
    // (which opens the editor). Selection is prevented by `user-select: none` on the track.
    event.stopPropagation()
    removeListeners()
    const session: DragSession = {
      task,
      mode,
      startX: event.clientX,
      dayWidth: width / timeline.days,
      startISO: span.start,
      endISO: span.end,
      moved: false,
    }
    dragRef.current = session
    const initial: PreviewState = { taskId: task.id, startISO: span.start, endISO: span.end }
    previewRef.current = initial
    setPreview(initial)

    const onMove = (nativeEvent: PointerEvent): void => {
      const active = dragRef.current
      if (active === null) return
      if (Math.abs(nativeEvent.clientX - active.startX) > 3) active.moved = true
      const delta = Math.round((nativeEvent.clientX - active.startX) / active.dayWidth)
      const span = dragSpan({ start: active.startISO, end: active.endISO }, delta, active.mode)
      const next: PreviewState = { taskId: active.task.id, startISO: span.start, endISO: span.end }
      previewRef.current = next
      setPreview(next)
    }
    const onUp = (): void => { finishDrag() }
    listenersRef.current = { move: onMove, up: onUp }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp, { once: true })
    window.addEventListener('pointercancel', onUp, { once: true })
  }

  const handleBarClick = (task: Task): void => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    onOpen(task)
  }

  const legend: { key: string; kind: string }[] = [{ key: 'gantt.legend.planned', kind: 'planned' }]
  if (region === 'archive') legend.push({ key: 'gantt.legend.completed', kind: 'completed' }, { key: 'gantt.legend.cancelled', kind: 'cancelled' })
  if (region === 'trash') legend.push({ key: 'gantt.legend.deleted', kind: 'deleted' })
  legend.push({ key: 'gantt.legend.today', kind: 'today' })

  return React.createElement('section', { className: 'tw-gantt' },
    React.createElement('div', { className: 'tw-gantt-head' },
      React.createElement('h3', null, t('gantt.title')),
      React.createElement('div', { className: 'tw-gantt-head-right' },
        React.createElement('p', null,
          `${formatMonthDay(timeline.start)} – ${formatMonthDay(timeline.end)} · ${readonlyHint}`),
        React.createElement('div', { className: 'tw-seg', role: 'group', 'aria-label': t('gantt.scale') },
          ...(['day', 'week', 'month'] as const).map(value => React.createElement('button', {
            key: value,
            type: 'button',
            'aria-pressed': scale === value,
            onClick: () => { onScaleChange(value) },
          }, t(`gantt.scale.${value}`)))))),
    React.createElement('div', { className: 'tw-gantt-body', style: { minWidth: `${String(bodyMinWidth)}px` } },
      React.createElement('div', { className: 'tw-gantt-row' },
        React.createElement('div', { className: 'tw-gantt-label' }, React.createElement('small', null, t('gantt.task'))),
        React.createElement('div', { className: 'tw-gantt-days' },
          ...days.map((day, index) => React.createElement('span', { key: day }, labelForDay(day, index) ?? '')))),
      ...rows.map(({ task, startDay, spanDays }) => {
        const overdue = task.phase === 'board' && isOverdue(task, today)
        const first = task.startAt ?? task.dueAt ?? ''
        const last = task.dueAt ?? task.startAt ?? ''
        const range = first === last ? formatMonthDay(first) : `${formatMonthDay(first)} – ${formatMonthDay(last)}`
        const geometry = previewGeometry(task)
        const draggable = editableRegion && task.phase === 'board'
        const dragging = preview?.taskId === task.id
        const marker = markerFor(task, timeline)
        const bar = React.createElement('div', {
          className: 'tw-gantt-bar',
          'data-color': task.color ?? 'slate',
          'data-overdue': overdue ? 'true' : undefined,
          'data-done': task.done ? 'true' : undefined,
          'data-draggable': draggable ? 'true' : undefined,
          'data-dragging': dragging ? 'true' : undefined,
          role: 'button',
          tabIndex: 0,
          'aria-label': `${task.title} · ${range}`,
          title: draggable ? `${range} · ${t('gantt.dragHint')}` : range,
          style: geometry,
          onClick: () => { handleBarClick(task) },
          onKeyDown: (event: React.KeyboardEvent) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              onOpen(task)
            }
          },
          onPointerDown: (event: React.PointerEvent) => {
            if (!draggable) return
            beginDrag(event, task, 'move')
          },
        },
        draggable
          ? [
            React.createElement('span', {
              key: 'start',
              className: 'tw-gantt-handle tw-gantt-handle--start',
              title: t('gantt.resizeStart'),
              'aria-hidden': true,
              onPointerDown: (event: React.PointerEvent) => {
                event.stopPropagation()
                beginDrag(event, task, 'start')
              },
            }),
            React.createElement('span', {
              key: 'end',
              className: 'tw-gantt-handle tw-gantt-handle--end',
              title: t('gantt.resizeEnd'),
              'aria-hidden': true,
              onPointerDown: (event: React.PointerEvent) => {
                event.stopPropagation()
                beginDrag(event, task, 'end')
              },
            }),
          ]
          : null,
        marker !== undefined
          ? React.createElement('span', {
            key: 'marker',
            className: 'tw-gantt-marker',
            'data-kind': marker.kind,
            title: t(marker.kind === 'completed' ? 'gantt.legend.completed' : marker.kind === 'cancelled' ? 'gantt.legend.cancelled' : 'gantt.legend.deleted'),
            style: { left: `${String(((marker.day - 0.5) / timeline.days) * 100)}%` },
          })
          : null)
        return React.createElement('div', { className: 'tw-gantt-row', key: task.id },
          React.createElement('div', {
            className: 'tw-gantt-label',
            'data-clickable': task.phase === 'trash' ? undefined : 'true',
            role: task.phase === 'trash' ? undefined : 'button',
            tabIndex: task.phase === 'trash' ? undefined : 0,
            onClick: () => { onOpen(task) },
            onKeyDown: (event: React.KeyboardEvent) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                onOpen(task)
              }
            },
          },
            React.createElement('span', { title: task.title }, task.title),
            React.createElement('small', null, range)),
          React.createElement('div', { className: 'tw-gantt-track', style: trackStyle(timeline.days) },
            bar,
            showToday
              ? React.createElement('div', {
                className: 'tw-gantt-today',
                style: { left: `${String(((todayDay - 1) / timeline.days) * 100)}%` },
              }, React.createElement('span', { className: 'tw-gantt-today-label' }, t('gantt.today')))
              : null))
      }),
      unscheduled.length > 0
        ? React.createElement('div', { className: 'tw-gantt-unscheduled' },
          React.createElement('span', null,
            editableRegion
              ? `${t('gantt.unscheduled')} ${String(unscheduled.length)} · ${t('gantt.unscheduledHint')}`
              : `${t('gantt.unscheduled')} ${String(unscheduled.length)}`),
          ...unscheduled.map(task => React.createElement('button', {
            key: task.id,
            type: 'button',
            className: 'tw-gantt-chip',
            disabled: task.phase === 'trash',
            onClick: () => { onOpen(task) },
          }, task.title)))
        : null),
    React.createElement('div', { className: 'tw-gantt-legend' },
      ...legend.map(item => React.createElement('span', { key: item.kind, className: 'tw-gantt-legend-item' },
        React.createElement('i', { 'data-kind': item.kind, 'aria-hidden': true }),
        t(item.key)))))
}
