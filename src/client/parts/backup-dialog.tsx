/** Backup list dialog: shows daily backups and offers a replace restore. */

import * as React from 'react'
import type { Translate } from '../dsh.ts'
import type { BackupEntry } from '../transport.ts'

export interface BackupDialogProps {
  entries: readonly BackupEntry[]
  loading: boolean
  error: string | undefined
  t: Translate
  onClose: () => void
  onRefresh: () => void
  onRestore: (name: string) => void
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${String(bytes)} B`
  return `${(bytes / 1024).toFixed(1)} KB`
}

/** Modal list of automatic daily backups. */
export function BackupDialog({ entries, loading, error, t, onClose, onRefresh, onRestore }: BackupDialogProps): React.ReactElement {
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('keydown', onKeyDown) }
  }, [onClose])

  return React.createElement('div', {
    className: 'tw-overlay',
    role: 'presentation',
    onClick: (event: React.MouseEvent) => { if (event.target === event.currentTarget) onClose() },
  },
  React.createElement('div', { className: 'tw-dialog', role: 'dialog', 'aria-modal': true, 'aria-label': t('backup.title') },
    React.createElement('h2', null, t('backup.title')),
    React.createElement('p', { className: 'tw-hint' }, t('backup.desc')),
    loading
      ? React.createElement('div', { className: 'tw-gantt-empty' }, t('backup.loading'))
      : error !== undefined
        ? React.createElement('div', { className: 'tw-error' },
          React.createElement('p', null, error),
          React.createElement('button', { type: 'button', className: 'tw-btn', onClick: onRefresh }, t('error.retry')))
        : entries.length === 0
          ? React.createElement('div', { className: 'tw-gantt-empty' }, t('backup.empty'))
          : React.createElement('div', { className: 'tw-backup-list' },
            ...entries.map(entry => React.createElement('div', { className: 'tw-backup-row', key: entry.name },
              React.createElement('span', { className: 'tw-backup-date' }, entry.date),
              React.createElement('span', { className: 'tw-backup-size' }, formatBytes(entry.bytes)),
              React.createElement('button', {
                type: 'button',
                className: 'tw-btn tw-btn--danger',
                onClick: () => { onRestore(entry.name) },
              }, t('action.restoreBackup')))),
    React.createElement('div', { className: 'tw-dialog-actions' },
      React.createElement('button', { type: 'button', className: 'tw-btn tw-btn--ghost', onClick: onRefresh }, t('action.refresh')),
      React.createElement('button', { type: 'button', className: 'tw-btn', onClick: onClose }, t('action.close'))))))
}
