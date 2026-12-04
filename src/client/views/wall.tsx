/** Sticky-note wall: responsive cards with complete / archive / delete actions. */

import * as React from 'react'
import { formatMonthDay, isOverdue, timestampToISODate } from '../../shared/timeline.ts'
import type { Task } from '../../shared/types.ts'
import type { Translate } from '../dsh.ts'
import { ArchiveIcon, RestoreIcon, TrashIcon } from '../icons.tsx'

export type Region = 'board' | 'archive' | 'trash'

export interface WallProps {
  tasks: readonly Task[]
  region: Region
  today: string
  t: Translate
  highlightId?: string | null
  onOpen: (task: Task) => void
  onComplete: (task: Task) => void
  onArchive: (task: Task) => void
  onTrash: (task: Task) => void
  onRestore: (task: Task) => void
  onPurge: (task: Task) => void
}

function stop(event: React.MouseEvent): void {
  event.stopPropagation()
}

function dateLabel(task: Task): string | undefined {
  if (task.startAt !== undefined && task.dueAt !== undefined) {
    return `${formatMonthDay(task.startAt)} – ${formatMonthDay(task.dueAt)}`
  }
  if (task.dueAt !== undefined) return formatMonthDay(task.dueAt)
  if (task.startAt !== undefined) return formatMonthDay(task.startAt)
  return undefined
}

function badgeFor(task: Task, t: Translate): string | undefined {
  if (task.phase === 'trash') return t('badge.deleted')
  if (task.phase !== 'archive') return undefined
  return task.archiveReason === 'cancelled' ? t('badge.cancelled') : t('badge.completed')
}

function timeBadgeFor(task: Task, t: Translate): string | undefined {
  if (task.phase === 'archive' && task.archivedAt !== undefined) {
    const date = timestampToISODate(task.archivedAt)
    return date === undefined ? undefined : `${t('date.archived')} ${formatMonthDay(date)}`
  }
  if (task.phase === 'trash' && task.deletedAt !== undefined) {
    const date = timestampToISODate(task.deletedAt)
    return date === undefined ? undefined : `${t('date.deleted')} ${formatMonthDay(date)}`
  }
  return undefined
}

function NoteCard({ task, region, today, t, highlightId, onOpen, onComplete, onArchive, onTrash, onRestore, onPurge }: WallProps & { task: Task }): React.ReactElement {
  const dates = dateLabel(task)
  const overdue = region === 'board' && isOverdue(task, today)
  const badge = badgeFor(task, t)
  const timeBadge = timeBadgeFor(task, t)
  return React.createElement('article', {
    className: 'tw-note',
    'data-color': task.color ?? 'slate',
    'data-phase': task.phase,
    'data-task-id': task.id,
    'data-highlight': highlightId === task.id ? 'true' : undefined,
    role: 'group',
    tabIndex: region === 'trash' ? -1 : 0,
    'aria-label': task.title,
    onClick: () => { if (region !== 'trash') onOpen(task) },
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        if (region !== 'trash') onOpen(task)
      }
    },
  },
  React.createElement('span', { className: 'tw-note-strip', 'aria-hidden': true }),
  React.createElement('h3', { className: 'tw-note-title', title: task.title }, task.title),
  task.notes.length > 0 ? React.createElement('p', { className: 'tw-note-notes', title: task.notes }, task.notes) : null,
  dates !== undefined
    ? React.createElement('span', { className: 'tw-note-dates' },
      React.createElement('span', null, dates),
      overdue ? React.createElement('span', { className: 'tw-overdue' }, t('date.overdue')) : null)
    : null,
  badge !== undefined
    ? React.createElement('span', { className: 'tw-note-badges' },
      React.createElement('span', { className: 'tw-note-badge' }, badge),
      timeBadge !== undefined ? React.createElement('span', { className: 'tw-note-badge' }, timeBadge) : null)
    : null,
  React.createElement('footer', { className: 'tw-note-footer' },
    React.createElement('div', { className: 'tw-note-actions' },
      region === 'board'
        ? [
          React.createElement('button', {
            key: 'complete',
            type: 'button',
            className: 'tw-icon-btn',
            title: `${t('action.complete')} · ${task.title}`,
            'aria-label': `${t('action.complete')} · ${task.title}`,
            onClick: (event: React.MouseEvent) => { stop(event); onComplete(task) },
          }, React.createElement('svg', { width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, 'aria-hidden': true }, React.createElement('circle', { cx: 8, cy: 8, r: 5.5 })), t('action.complete')),
          React.createElement('button', {
            key: 'archive',
            type: 'button',
            className: 'tw-icon-btn',
            title: t('action.archive'),
            'aria-label': t('action.archive'),
            onClick: (event: React.MouseEvent) => { stop(event); onArchive(task) },
          }, React.createElement(ArchiveIcon, null)),
        ]
        : null,
      region === 'archive'
        ? React.createElement('button', {
          type: 'button',
          className: 'tw-icon-btn',
          onClick: (event: React.MouseEvent) => { stop(event); onRestore(task) },
        }, React.createElement(RestoreIcon, null), t('action.restore'))
        : null,
      region === 'trash'
        ? React.createElement('button', {
          type: 'button',
          className: 'tw-icon-btn',
          onClick: (event: React.MouseEvent) => { stop(event); onRestore(task) },
        }, React.createElement(RestoreIcon, null), t('action.restore'))
        : null,
    ),
    React.createElement('div', { className: 'tw-note-actions' },
      region === 'board' || region === 'archive'
        ? React.createElement('button', {
          type: 'button',
          className: 'tw-icon-btn tw-icon-btn--danger',
          title: t('action.delete'),
          'aria-label': t('action.delete'),
          onClick: (event: React.MouseEvent) => { stop(event); onTrash(task) },
        }, React.createElement(TrashIcon, null))
        : null,
      region === 'trash'
        ? React.createElement('button', {
          type: 'button',
          className: 'tw-icon-btn tw-icon-btn--danger',
          onClick: (event: React.MouseEvent) => { stop(event); onPurge(task) },
        }, React.createElement(TrashIcon, null), t('action.purge'))
        : null,
    ),
  ))
}

/** Render the wall for one region. */
export function StickyWall(props: WallProps): React.ReactElement {
  return React.createElement('div', { className: 'tw-wall' },
    ...props.tasks.map(task => React.createElement(NoteCard, { key: task.id, ...props, task })))
}
