/** Data and backup information dialog: path, counts, revision and backup retention. */

import * as React from 'react'
import type { Translate } from '../dsh.ts'

export interface DataInfoDialogProps {
  dataFile: string
  backupKeep: number
  counts: { total: number; board: number; archive: number; trash: number }
  revision: number
  t: Translate
  onClose: () => void
  onCopyPath: () => void
  onOpenBackups: () => void
}

/** Modal summary of where the data lives and how many tasks it holds. */
export function DataInfoDialog({ dataFile, backupKeep, counts, revision, t, onClose, onCopyPath, onOpenBackups }: DataInfoDialogProps): React.ReactElement {
  const closeRef = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => {
    closeRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('keydown', onKeyDown) }
  }, [onClose])

  const rows: { label: string; value: string }[] = [
    { label: t('dataInfo.total'), value: String(counts.total) },
    { label: t('dataInfo.board'), value: String(counts.board) },
    { label: t('dataInfo.archive'), value: String(counts.archive) },
    { label: t('dataInfo.trash'), value: String(counts.trash) },
    { label: t('dataInfo.revision'), value: String(revision) },
    { label: t('dataInfo.backupKeep'), value: String(backupKeep) },
  ]

  return React.createElement('div', {
    className: 'tw-overlay',
    role: 'presentation',
    onClick: (event: React.MouseEvent) => { if (event.target === event.currentTarget) onClose() },
  },
  React.createElement('div', { className: 'tw-dialog', role: 'dialog', 'aria-modal': true, 'aria-label': t('dataInfo.title') },
    React.createElement('h2', null, t('dataInfo.title')),
    React.createElement('div', { className: 'tw-field' },
      React.createElement('label', null, t('dataInfo.path')),
      React.createElement('div', { className: 'tw-path-row' },
        React.createElement('code', { className: 'tw-path', title: dataFile }, dataFile),
        React.createElement('button', { type: 'button', className: 'tw-btn', onClick: onCopyPath }, t('dataInfo.copyPath')))),
    React.createElement('div', { className: 'tw-kv-list' },
      ...rows.map(row => React.createElement('div', { className: 'tw-kv', key: row.label },
        React.createElement('span', null, row.label),
        React.createElement('strong', null, row.value)))),
    React.createElement('p', { className: 'tw-hint' }, t('dataInfo.hint')),
    React.createElement('div', { className: 'tw-dialog-actions' },
      React.createElement('button', { type: 'button', className: 'tw-btn', onClick: onOpenBackups }, t('backup.title')),
      React.createElement('button', { ref: closeRef, type: 'button', className: 'tw-btn tw-btn--primary', onClick: onClose }, t('action.close')))))
}
