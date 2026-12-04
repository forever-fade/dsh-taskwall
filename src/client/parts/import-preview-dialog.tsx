/** Import preview: shows merge/replace counts before writing anything. */

import * as React from 'react'
import type { Translate } from '../dsh.ts'
import type { ImportPreviewPayload } from '../transport.ts'

export interface ImportPreviewDialogProps {
  mode: 'merge' | 'replace'
  preview: ImportPreviewPayload
  t: Translate
  onCancel: () => void
  onConfirm: () => void
}

/** Modal preview of an import; the Host has already validated the file. */
export function ImportPreviewDialog({ mode, preview, t, onCancel, onConfirm }: ImportPreviewDialogProps): React.ReactElement {
  const cancelRef = React.useRef<HTMLButtonElement>(null)
  const dialogRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    cancelRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCancel()
        return
      }
      if (event.key !== 'Tab') return
      const root = dialogRef.current
      if (root === null) return
      const focusable = Array.from(root.querySelectorAll<HTMLElement>('button:not([disabled])'))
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

  const rows: { label: string; value: string }[] = [
    { label: t('importPreview.added'), value: String(preview.added) },
    { label: t('importPreview.updated'), value: String(preview.updated) },
    { label: t('importPreview.skipped'), value: String(preview.skipped) },
    { label: t('importPreview.total'), value: String(preview.total) },
  ]

  return React.createElement('div', {
    className: 'tw-overlay',
    role: 'presentation',
    onClick: (event: React.MouseEvent) => { if (event.target === event.currentTarget) onCancel() },
  },
  React.createElement('div', {
    ref: dialogRef,
    className: 'tw-dialog',
    role: 'dialog',
    'aria-modal': true,
    'aria-label': t('importPreview.title'),
  },
    React.createElement('h2', null, t('importPreview.title')),
    React.createElement('p', { className: 'tw-hint' },
      mode === 'replace' ? t('importPreview.replaceHint') : t('importPreview.mergeHint')),
    React.createElement('div', { className: 'tw-kv-list' },
      ...rows.map(row => React.createElement('div', { className: 'tw-kv', key: row.label },
        React.createElement('span', null, row.label),
        React.createElement('strong', null, row.value)))),
    preview.warnings.length > 0
      ? React.createElement('p', { className: 'tw-hint' }, `${t('importPreview.warnings')}: ${String(preview.warnings.length)}`)
      : null,
    React.createElement('div', { className: 'tw-dialog-actions' },
      React.createElement('button', { ref: cancelRef, type: 'button', className: 'tw-btn tw-btn--ghost', onClick: onCancel }, t('action.cancel')),
      React.createElement('button', {
        type: 'button',
        className: mode === 'replace' ? 'tw-btn tw-btn--danger' : 'tw-btn tw-btn--primary',
        onClick: onConfirm,
      }, mode === 'replace' ? t('action.importReplace') : t('action.importMerge')))))
}
