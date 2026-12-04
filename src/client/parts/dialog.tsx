/** Create/edit task dialog. Owns only form state; persistence stays with the page. */

import * as React from 'react'
import { MAX_NOTES_LENGTH, MAX_TITLE_LENGTH, TASK_COLORS } from '../../shared/limits.ts'
import type { Task, TaskColor } from '../../shared/types.ts'
import type { Translate } from '../dsh.ts'

export interface TaskDraft {
  title: string
  notes: string
  startAt: string
  dueAt: string
  color: TaskColor
}

export interface SaveOutcome {
  ok: boolean
  message?: string
}

export interface TaskDialogProps {
  mode: 'create' | 'edit'
  task?: Task
  t: Translate
  onCancel: () => void
  onSave: (draft: TaskDraft) => Promise<SaveOutcome>
}

function initialDraft(task: Task | undefined): TaskDraft {
  return {
    title: task?.title ?? '',
    notes: task?.notes ?? '',
    startAt: task?.startAt ?? '',
    dueAt: task?.dueAt ?? '',
    color: task?.color ?? 'slate',
  }
}

/** Modal task editor. Escape and overlay clicks cancel; Ctrl/Cmd+Enter saves. */
export function TaskDialog({ mode, task, t, onCancel, onSave }: TaskDialogProps): React.ReactElement {
  const [draft, setDraft] = React.useState<TaskDraft>(() => initialDraft(task))
  const [error, setError] = React.useState<string>('')
  const [saving, setSaving] = React.useState(false)
  const titleRef = React.useRef<HTMLInputElement>(null)
  const dialogRef = React.useRef<HTMLFormElement>(null)

  React.useEffect(() => {
    titleRef.current?.focus()
  }, [])

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCancel()
        return
      }
      if (event.key !== 'Tab') return
      const root = dialogRef.current
      if (root === null) return
      const focusable = Array.from(root.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )).filter(element => element.getClientRects().length > 0)
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (first === undefined || last === undefined) return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('keydown', onKeyDown) }
  }, [onCancel])

  const submit = async (): Promise<void> => {
    const title = draft.title.trim()
    if (title.length === 0) {
      setError(t('field.titleRequired'))
      return
    }
    if (draft.startAt !== '' && draft.dueAt !== '' && draft.dueAt < draft.startAt) {
      setError(t('field.dueBeforeStart'))
      return
    }
    setSaving(true)
    const outcome = await onSave({ ...draft, title })
    setSaving(false)
    if (!outcome.ok) setError(outcome.message ?? t('toast.failed'))
  }

  const set = <K extends keyof TaskDraft>(key: K, value: TaskDraft[K]): void => {
    setDraft(current => ({ ...current, [key]: value }))
    setError('')
  }

  return React.createElement('div', {
    className: 'tw-overlay',
    role: 'presentation',
    onClick: (event: React.MouseEvent) => { if (event.target === event.currentTarget) onCancel() },
  },
  React.createElement('form', {
    ref: dialogRef,
    className: 'tw-dialog',
    role: 'dialog',
    'aria-modal': true,
    'aria-label': mode === 'create' ? t('dialog.newTitle') : t('dialog.editTitle'),
    onSubmit: (event: React.FormEvent) => { event.preventDefault(); void submit() },
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault()
        void submit()
      }
    },
  },
  React.createElement('h2', null, mode === 'create' ? t('dialog.newTitle') : t('dialog.editTitle')),
  React.createElement('div', { className: 'tw-field' },
    React.createElement('label', { htmlFor: 'tw-task-title' }, t('field.title')),
    React.createElement('input', {
      id: 'tw-task-title',
      ref: titleRef,
      className: 'tw-input',
      value: draft.title,
      maxLength: MAX_TITLE_LENGTH,
      placeholder: t('field.titlePlaceholder'),
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => { set('title', event.target.value) },
    })),
  React.createElement('div', { className: 'tw-field' },
    React.createElement('label', { htmlFor: 'tw-task-notes' }, t('field.notes')),
    React.createElement('textarea', {
      id: 'tw-task-notes',
      className: 'tw-textarea',
      value: draft.notes,
      maxLength: MAX_NOTES_LENGTH,
      placeholder: t('field.notesPlaceholder'),
      onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => { set('notes', event.target.value) },
    })),
  React.createElement('div', { className: 'tw-dialog-row' },
    React.createElement('div', { className: 'tw-field' },
      React.createElement('label', { htmlFor: 'tw-task-start' }, t('field.start')),
      React.createElement('input', {
        id: 'tw-task-start',
        className: 'tw-input',
        type: 'date',
        value: draft.startAt,
        onChange: (event: React.ChangeEvent<HTMLInputElement>) => { set('startAt', event.target.value) },
      })),
    React.createElement('div', { className: 'tw-field' },
      React.createElement('label', { htmlFor: 'tw-task-due' }, t('field.due')),
      React.createElement('input', {
        id: 'tw-task-due',
        className: 'tw-input',
        type: 'date',
        value: draft.dueAt,
        onChange: (event: React.ChangeEvent<HTMLInputElement>) => { set('dueAt', event.target.value) },
      }))),
  React.createElement('div', { className: 'tw-field' },
    React.createElement('label', null, t('field.color')),
    React.createElement('div', { className: 'tw-color-row', role: 'group', 'aria-label': t('field.color') },
      ...TASK_COLORS.map(color => React.createElement('button', {
        key: color,
        type: 'button',
        className: 'tw-color-dot',
        'data-color': color,
        'aria-pressed': draft.color === color,
        'aria-label': t(`field.color.${color}`),
        title: t(`field.color.${color}`),
        onClick: () => { set('color', color) },
      })))),
  React.createElement('span', { className: 'tw-hint' }, t('field.dateHint')),
  error.length > 0 ? React.createElement('span', { className: 'tw-error-text', role: 'alert' }, error) : null,
  React.createElement('div', { className: 'tw-dialog-actions' },
    React.createElement('button', { type: 'button', className: 'tw-btn tw-btn--ghost', onClick: onCancel }, t('action.cancel')),
    React.createElement('button', { type: 'submit', className: 'tw-btn tw-btn--primary', disabled: saving }, saving ? '…' : t('action.save')))))
}
