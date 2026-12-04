/** TaskWall page: header, region tabs, search, sticky wall / Gantt, dialogs and toasts. */

import * as React from 'react'
import { MAX_IMPORT_BYTES } from '../shared/limits.ts'
import { archiveStats, trashStats } from '../shared/stats.ts'
import { formatMonthDay, timestampToISODate, todayISO } from '../shared/timeline.ts'
import type { Command, Task, TaskColor } from '../shared/types.ts'
import { dataFilePath, restoreCommand, scheduleCommand } from './actions.ts'
import { loadPrefs, savePrefs, type SortMode, type UiPrefs, type ViewMode } from './prefs.ts'
import type { Translate } from './dsh.ts'
import { GanttIcon, PlusIcon, SearchIcon, WallIcon } from './icons.tsx'
import { BackupDialog } from './parts/backup-dialog.tsx'
import { DataInfoDialog } from './parts/data-info-dialog.tsx'
import { TaskDialog, type SaveOutcome, type TaskDraft } from './parts/dialog.tsx'
import { ImportPreviewDialog } from './parts/import-preview-dialog.tsx'
import { StatsBar, type StatItem } from './parts/stats.tsx'
import { ToastView } from './parts/toast-host.tsx'
import type { TaskwallStore } from './store.ts'
import type { ToastController } from './toast.ts'
import type { BackupEntry, ImportPreviewPayload } from './transport.ts'
import { GanttBoard } from './views/gantt.tsx'
import { StickyWall, type Region } from './views/wall.tsx'

export interface TaskwallPageProps {
  store: TaskwallStore
  toast: ToastController
  t: Translate
}

type DialogState = { mode: 'create' } | { mode: 'edit'; task: Task } | null

interface ConfirmState {
  titleKey: string
  bodyKey: string
  confirmKey: string
  onConfirm: () => void
}

const REGIONS: readonly Region[] = ['board', 'archive', 'trash']

const ERROR_KEYS: Record<string, string> = {
  'taskwall/invalid-input': 'error.invalidInput',
  'taskwall/conflict': 'error.conflict',
  'taskwall/io-error': 'error.ioError',
  'taskwall/too-large': 'error.tooLarge',
  'taskwall/unsupported-version': 'error.unsupported',
  'taskwall/internal': 'error.internal',
}

function errorKey(code: string | undefined): string {
  return code === undefined ? 'toast.failed' : ERROR_KEYS[code] ?? 'toast.failed'
}

interface PanelBoundaryProps {
  t: Translate
  children?: React.ReactNode
}

class PanelErrorBoundary extends React.Component<PanelBoundaryProps, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  override componentDidCatch(error: Error): void {
    // Never log task content; only the render error itself.
    console.error('[taskwall] render failed:', error.message)
  }

  override render(): React.ReactNode {
    if (this.state.failed) {
      return React.createElement('div', { className: 'tw-error', role: 'alert' },
        React.createElement('h3', null, this.props.t('error.render')),
        React.createElement('button', {
          type: 'button',
          className: 'tw-btn',
          onClick: () => { window.location.reload() },
        }, this.props.t('error.retry')))
    }
    return this.props.children
  }
}

function generateId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  bytes[6] = (bytes[6] ?? 0) & 0x0f | 0x40
  bytes[8] = (bytes[8] ?? 0) & 0x3f | 0x80
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

function sortTasks(tasks: readonly Task[], mode: SortMode): Task[] {
  const copy = [...tasks]
  if (mode === 'created') {
    copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  } else if (mode === 'due') {
    copy.sort((a, b) => (a.dueAt ?? '9999-99-99').localeCompare(b.dueAt ?? '9999-99-99'))
  } else {
    copy.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }
  return copy
}

function matchTask(task: Task, query: string): boolean {
  if (query.length === 0) return true
  return task.title.toLocaleLowerCase().includes(query) || task.notes.toLocaleLowerCase().includes(query)
}

function Skeleton(): React.ReactElement {
  return React.createElement('div', { className: 'tw-skeleton-grid' },
    ...Array.from({ length: 8 }, (_, index) => React.createElement('div', { key: index, className: 'tw-skeleton' })))
}

function EmptyState(props: { title: string; description: string; actionLabel?: string; onAction?: () => void }): React.ReactElement {
  return React.createElement('div', { className: 'tw-empty' },
    React.createElement('h3', null, props.title),
    React.createElement('p', null, props.description),
    props.actionLabel !== undefined && props.onAction !== undefined
      ? React.createElement('button', { type: 'button', className: 'tw-btn tw-btn--primary', onClick: props.onAction }, props.actionLabel)
      : null)
}

function ConfirmDialog({ state, t, onCancel }: { state: ConfirmState; t: Translate; onCancel: () => void }): React.ReactElement {
  const dialogRef = React.useRef<HTMLDivElement>(null)
  const cancelRef = React.useRef<HTMLButtonElement>(null)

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
    'aria-label': t(state.titleKey),
    'aria-describedby': 'tw-confirm-body',
  },
    React.createElement('h2', null, t(state.titleKey)),
    React.createElement('p', { id: 'tw-confirm-body', className: 'tw-hint' }, t(state.bodyKey)),
    React.createElement('div', { className: 'tw-dialog-actions' },
      React.createElement('button', { ref: cancelRef, type: 'button', className: 'tw-btn tw-btn--ghost', onClick: onCancel }, t('action.cancel')),
      React.createElement('button', {
        type: 'button',
        className: 'tw-btn tw-btn--danger',
        onClick: () => { state.onConfirm(); onCancel() },
      }, t(state.confirmKey)))))
}

/** Root page component registered under the `main` keyed slot. */
export function TaskwallPage({ store, toast, t }: TaskwallPageProps): React.ReactElement {
  const state = React.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
  const [prefs, setPrefs] = React.useState<UiPrefs>(() => loadPrefs())
  const [region, setRegion] = React.useState<Region>('board')
  const [search, setSearch] = React.useState('')
  const [dialog, setDialog] = React.useState<DialogState>(null)
  const [confirm, setConfirm] = React.useState<ConfirmState | null>(null)
  const [highlightId, setHighlightId] = React.useState<string | null>(null)
  const [dataMenuOpen, setDataMenuOpen] = React.useState(false)
  const [dataInfoOpen, setDataInfoOpen] = React.useState(false)
  const [pendingImport, setPendingImport] = React.useState<{ json: string; mode: 'merge' | 'replace'; preview: ImportPreviewPayload } | null>(null)
  const [backupsOpen, setBackupsOpen] = React.useState(false)
  const [backups, setBackups] = React.useState<BackupEntry[]>([])
  const [backupsLoading, setBackupsLoading] = React.useState(false)
  const [backupsError, setBackupsError] = React.useState<string | undefined>(undefined)
  const dataMenuRef = React.useRef<HTMLDivElement>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const importModeRef = React.useRef<'merge' | 'replace'>('merge')
  const searchRef = React.useRef<HTMLInputElement>(null)
  const today = todayISO(new Date())
  const view: ViewMode = prefs.views[region]
  const sort: SortMode = prefs.sort
  const setView = (mode: ViewMode): void => {
    setPrefs(current => ({ ...current, views: { ...current.views, [region]: mode } }))
  }
  const setSort = (mode: SortMode): void => {
    setPrefs(current => ({ ...current, sort: mode }))
  }

  React.useEffect(() => { savePrefs(prefs) }, [prefs])

  React.useEffect(() => { void store.refresh() }, [store])

  React.useEffect(() => {
    const refresh = (): void => { void store.refresh() }
    const onVisibility = (): void => { if (document.visibilityState === 'visible') refresh() }
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [store])

  React.useEffect(() => {
    if (!dataMenuOpen) return
    const onPointerDown = (event: PointerEvent): void => {
      if (dataMenuRef.current !== null && !dataMenuRef.current.contains(event.target as Node)) {
        setDataMenuOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => { document.removeEventListener('pointerdown', onPointerDown) }
  }, [dataMenuOpen])

  const doImport = async (json: string, mode: 'merge' | 'replace'): Promise<void> => {
    const result = await store.importData(json, mode)
    if (!result.ok) {
      toast.show(errorKey(result.error?.code))
      return
    }
    toast.show(mode === 'replace' ? 'toast.importedReplace' : 'toast.importedMerge')
  }

  const exportData = async (): Promise<void> => {
    setDataMenuOpen(false)
    try {
      const payload = await store.exportData()
      const blob = new Blob([payload.json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = payload.filename
      anchor.style.display = 'none'
      document.body.append(anchor)
      anchor.click()
      anchor.remove()
      setTimeout(() => { URL.revokeObjectURL(url) }, 1000)
      toast.show('toast.exported')
    } catch {
      toast.show('toast.failed')
    }
  }

  const requestImport = (mode: 'merge' | 'replace'): void => {
    importModeRef.current = mode
    setDataMenuOpen(false)
    fileInputRef.current?.click()
  }

  const loadBackups = async (): Promise<void> => {
    setBackupsLoading(true)
    setBackupsError(undefined)
    const result = await store.listBackups()
    setBackupsLoading(false)
    if (!result.ok) {
      setBackupsError(t(errorKey(result.error?.code)))
      return
    }
    setBackups(result.backups)
  }

  const openBackups = (): void => {
    setDataMenuOpen(false)
    setBackupsOpen(true)
    void loadBackups()
  }

  const requestRestoreBackup = (name: string): void => {
    setConfirm({
      titleKey: 'confirm.restore.title',
      bodyKey: 'confirm.restore.body',
      confirmKey: 'action.restoreBackup',
      onConfirm: () => {
        void (async () => {
          const result = await store.restoreBackup(name)
          if (!result.ok) {
            toast.show(errorKey(result.error?.code))
            return
          }
          setBackupsOpen(false)
          toast.show('toast.restoredBackup')
        })()
      },
    })
  }

  const onImportFile = async (event: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file === undefined) return
    if (file.size > MAX_IMPORT_BYTES) {
      toast.show('error.tooLarge')
      return
    }
    let text: string
    try {
      text = await file.text()
    } catch {
      toast.show('toast.failed')
      return
    }
    const mode = importModeRef.current
    const preview = await store.inspectImport(text, mode)
    if (!preview.ok) {
      toast.show(errorKey(preview.error?.code))
      return
    }
    setPendingImport({ json: text, mode, preview: preview.result })
  }

  const confirmPendingImport = async (): Promise<void> => {
    const pending = pendingImport
    if (pending === null) return
    setPendingImport(null)
    await doImport(pending.json, pending.mode)
  }

  const copyDataPath = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(dataFilePath(state.dataDir))
      toast.show('toast.pathCopied')
    } catch {
      toast.show('toast.failed')
    }
  }

  const openCreate = React.useCallback(() => { setDialog({ mode: 'create' }) }, [])
  const openTask = React.useCallback((task: Task) => {
    if (task.phase !== 'trash') setDialog({ mode: 'edit', task })
  }, [])

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented || dialog !== null || confirm !== null) return
      const target = event.target
      const inField = target instanceof HTMLElement
        && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      if (inField || event.metaKey || event.ctrlKey || event.altKey) return
      if (event.key === '/') {
        event.preventDefault()
        searchRef.current?.focus()
      } else if (event.key === 'n' || event.key === 'N') {
        event.preventDefault()
        openCreate()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('keydown', onKeyDown) }
  }, [confirm, dialog, openCreate])

  const runCommand = React.useCallback(async (
    command: Command,
    successKey: string,
    undo?: { kind: 'restore' | 'undelete'; id: string },
  ): Promise<boolean> => {
    const outcome = await store.dispatch(command)
    if (!outcome.ok) {
      toast.show(errorKey(outcome.error?.code))
      return false
    }
    if (undo === undefined) {
      toast.show(successKey)
    } else {
      toast.show(successKey, async () => {
        const task = store.task(undo.id)
        if (task === undefined) return
        const inverse: Command = undo.kind === 'restore'
          ? { kind: 'restore', id: task.id, baseRevision: task.revision }
          : { kind: 'undelete', id: task.id, baseRevision: task.revision }
        const result = await store.dispatch(inverse)
        if (!result.ok) toast.show(errorKey(result.error?.code))
      })
    }
    return true
  }, [store, toast])

  const saveDraft = async (draft: TaskDraft): Promise<SaveOutcome> => {
    if (dialog === null) return { ok: false }
    const startAt = draft.startAt === '' ? null : draft.startAt
    const dueAt = draft.dueAt === '' ? null : draft.dueAt
    const color: TaskColor = draft.color
    let command: Command
    if (dialog.mode === 'create') {
      const create: Extract<Command, { kind: 'create' }> = {
        kind: 'create', id: generateId(), title: draft.title, notes: draft.notes, color,
      }
      if (startAt !== null) create.startAt = startAt
      if (dueAt !== null) create.dueAt = dueAt
      command = create
    } else {
      command = {
        kind: 'update',
        id: dialog.task.id,
        baseRevision: dialog.task.revision,
        patch: { title: draft.title, notes: draft.notes, startAt, dueAt, color },
      }
    }
    const outcome = await store.dispatch(command)
    if (!outcome.ok) {
      if (outcome.error?.code === 'taskwall/conflict') {
        setDialog(null)
        toast.show('error.conflict')
        return { ok: false, message: t('error.conflict') }
      }
      return { ok: false, message: t(errorKey(outcome.error?.code)) }
    }
    setDialog(null)
    if (dialog.mode === 'create') {
      setRegion('board')
      setSearch('')
      setHighlightId(command.kind === 'create' ? command.id : null)
      toast.show('toast.created')
    } else {
      toast.show('toast.saved')
    }
    return { ok: true }
  }

  const requestPurge = (task: Task): void => {
    setConfirm({
      titleKey: 'confirm.purge.title',
      bodyKey: 'confirm.purge.body',
      confirmKey: 'action.purge',
      onConfirm: () => { void runCommand({ kind: 'purge', id: task.id, baseRevision: task.revision }, 'toast.purged') },
    })
  }

  const requestEmptyTrash = (): void => {
    if (state.file === null) return
    setConfirm({
      titleKey: 'confirm.empty.title',
      bodyKey: 'confirm.empty.body',
      confirmKey: 'action.emptyTrash',
      onConfirm: () => {
        if (state.file === null) return
        void runCommand({ kind: 'emptyTrash', baseRevision: state.file.revision }, 'toast.emptied')
      },
    })
  }

  const file = state.file
  const dataFile = dataFilePath(state.dataDir)
  const allTasks = file?.tasks ?? []
  const counts = {
    board: allTasks.filter(task => task.phase === 'board').length,
    archive: allTasks.filter(task => task.phase === 'archive').length,
    trash: allTasks.filter(task => task.phase === 'trash').length,
  }
  const archiveInfo = archiveStats(allTasks, new Date())
  const trashInfo = trashStats(allTasks)
  const statsItems: StatItem[] = region === 'archive'
    ? (archiveInfo.total === 0 ? [] : [
      { label: t('stats.totalArchive'), value: String(archiveInfo.total), hint: `${t('stats.completed')} ${String(archiveInfo.completed)} · ${t('stats.cancelled')} ${String(archiveInfo.cancelled)}` },
      { label: t('stats.recentCompleted'), value: String(archiveInfo.recentCompleted) },
      { label: t('stats.completionRate'), value: `${String(archiveInfo.completionRate)}%` },
      ...(archiveInfo.averageCompletionDays === null ? [] : [{
        label: t('stats.avgCompletion'),
        value: `${String(archiveInfo.averageCompletionDays)} ${t('unit.days')}`,
      }]),
    ])
    : region === 'trash' && trashInfo.total > 0
      ? [
        { label: t('stats.totalTrash'), value: String(trashInfo.total) },
        {
          label: t('stats.latestDeleted'),
          value: trashInfo.latestDeletedAt === undefined
            ? '—'
            : (() => { const date = timestampToISODate(trashInfo.latestDeletedAt); return date === undefined ? '—' : formatMonthDay(date) })(),
        },
        { label: t('stats.fromArchive'), value: String(trashInfo.fromArchive) },
      ]
      : []
  const query = React.useDeferredValue(search).trim().toLocaleLowerCase()
  const visible = sortTasks(allTasks.filter(task => task.phase === region && matchTask(task, query)), sort)

  const header = React.createElement('header', { className: 'tw-heading' },
    React.createElement('h1', null, t('panel.title')),
    React.createElement('div', { className: 'tw-heading-right' },
      React.createElement('div', { className: 'tw-seg', role: 'group', 'aria-label': t('view.label') },
        React.createElement('button', { type: 'button', 'aria-pressed': view === 'wall', onClick: () => { setView('wall') } },
          React.createElement(WallIcon, null), t('view.wall')),
        React.createElement('button', { type: 'button', 'aria-pressed': view === 'gantt', onClick: () => { setView('gantt') } },
          React.createElement(GanttIcon, null), t('view.gantt'))),
      React.createElement('div', { className: 'tw-data', ref: dataMenuRef },
        React.createElement('button', {
          type: 'button',
          className: 'tw-btn tw-btn--ghost',
          'aria-haspopup': 'menu',
          'aria-expanded': dataMenuOpen,
          onClick: () => { setDataMenuOpen(open => !open) },
        }, t('action.data')),
        dataMenuOpen
          ? React.createElement('div', { className: 'tw-menu', role: 'menu' },
            React.createElement('button', { type: 'button', role: 'menuitem', onClick: () => { void exportData() } }, t('action.export')),
            React.createElement('button', { type: 'button', role: 'menuitem', onClick: () => { requestImport('merge') } }, t('action.importMerge')),
            React.createElement('button', { type: 'button', role: 'menuitem', onClick: () => { requestImport('replace') } }, t('action.importReplace')),
            React.createElement('button', { type: 'button', role: 'menuitem', onClick: openBackups }, t('backup.title')),
            React.createElement('button', { type: 'button', role: 'menuitem', onClick: () => { setDataMenuOpen(false); setDataInfoOpen(true) } }, t('dataInfo.title')))
          : null)))

  const tabs = React.createElement('div', { className: 'tw-tabs', role: 'tablist' },
    ...REGIONS.map(value => React.createElement('button', {
      key: value,
      type: 'button',
      role: 'tab',
      'aria-selected': region === value,
      className: 'tw-tab',
      onClick: () => { setRegion(value) },
    },
    t(`tabs.${value}`),
    React.createElement('span', { className: 'tw-tab-count' }, String(counts[value])))))

  const sortSelect = React.createElement('select', {
    className: 'tw-select',
    'aria-label': t('sort.label'),
    value: sort,
    onChange: (event: React.ChangeEvent<HTMLSelectElement>) => { setSort(event.target.value as SortMode) },
  },
  React.createElement('option', { value: 'updated' }, t('sort.updated')),
  React.createElement('option', { value: 'created' }, t('sort.created')),
  React.createElement('option', { value: 'due' }, t('sort.due')))

  const toolbar = React.createElement('div', { className: 'tw-toolbar' },
    tabs,
    React.createElement('div', { className: 'tw-tools' },
      sortSelect,
      region === 'trash' && counts.trash > 0
        ? React.createElement('button', { type: 'button', className: 'tw-btn tw-btn--danger', onClick: requestEmptyTrash }, t('action.emptyTrash'))
        : null))

  const searchRow = React.createElement('div', { className: 'tw-search' },
    React.createElement(SearchIcon, null),
    React.createElement('input', {
      ref: searchRef,
      type: 'search',
      value: search,
      placeholder: t(`search.placeholder.${region}`),
      'aria-label': t(`search.placeholder.${region}`),
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => { setSearch(event.target.value) },
    }),
    search.length > 0
      ? React.createElement('button', { type: 'button', className: 'tw-btn tw-btn--ghost', onClick: () => { setSearch('') } }, t('search.clear'))
      : React.createElement('span', { className: 'tw-search-hint' }, t('search.hint')))

  let body: React.ReactNode
  if (file === null && state.status !== 'error') {
    body = Skeleton()
  } else if (file === null) {
    body = React.createElement('div', { className: 'tw-error' },
      React.createElement('h3', null, t('error.title')),
      React.createElement('p', null, t(errorKey(state.error?.code))),
      state.dataDir.length > 0 ? React.createElement('p', { className: 'tw-hint' }, state.dataDir) : null,
      React.createElement('button', { type: 'button', className: 'tw-btn', onClick: () => { void store.refresh() } }, t('error.retry')))
  } else if (visible.length === 0) {
    if (query.length > 0) {
      body = React.createElement(EmptyState, {
        title: t('empty.search.title'),
        description: `${t('empty.search.desc')} 「${search.trim()}」`,
        actionLabel: t('search.clear'),
        onAction: () => { setSearch('') },
      })
    } else if (region === 'board') {
      body = React.createElement(EmptyState, {
        title: t('empty.board.title'), description: t('empty.board.desc'), actionLabel: t('action.newFirst'), onAction: openCreate,
      })
    } else if (region === 'archive') {
      body = React.createElement(EmptyState, { title: t('empty.archive.title'), description: t('empty.archive.desc') })
    } else {
      body = React.createElement(EmptyState, { title: t('empty.trash.title'), description: t('empty.trash.desc') })
    }
  } else if (view === 'gantt') {
    body = React.createElement(GanttBoard, {
      tasks: visible,
      region,
      today,
      t,
      scale: prefs.ganttScale,
      onScaleChange: (nextScale) => {
        setPrefs(current => ({ ...current, ganttScale: nextScale }))
      },
      onOpen: openTask,
      onSchedule: (task, startAt, dueAt) => {
        void runCommand(scheduleCommand(task, startAt, dueAt), 'toast.saved')
      },
    })
  } else {
    body = React.createElement(StickyWall, {
      tasks: visible,
      region,
      today,
      t,
      highlightId,
      onOpen: openTask,
      onComplete: task => { void runCommand({ kind: 'complete', id: task.id, baseRevision: task.revision }, 'toast.completed', { kind: 'restore', id: task.id }) },
      onArchive: task => { void runCommand({ kind: 'archive', id: task.id, baseRevision: task.revision, reason: 'cancelled' }, 'toast.archived', { kind: 'restore', id: task.id }) },
      onTrash: task => { void runCommand({ kind: 'trash', id: task.id, baseRevision: task.revision }, 'toast.trashed', { kind: 'undelete', id: task.id }) },
      onRestore: task => { void runCommand(restoreCommand(task, region === 'trash'), 'toast.restored') },
      onPurge: requestPurge,
    })
  }

  return React.createElement('div', { className: 'tw-page', 'data-tw-root': true },
    React.createElement('div', { className: 'tw-scroll' },
      React.createElement('div', { className: 'tw-content' },
        header,
        toolbar,
        searchRow,
        React.createElement(StatsBar, { items: statsItems, label: region === 'archive' ? t('tabs.archive') : t('tabs.trash') }),
        state.readOnly
          ? React.createElement('div', { className: 'tw-warning tw-warning--danger', role: 'alert' },
            t('error.readOnly'),
            state.dataDir.length > 0 ? ` (${state.dataDir})` : null)
          : null,
        !state.readOnly && state.warnings.length > 0
          ? React.createElement('div', {
            className: 'tw-warning',
            title: state.warnings.join('\n'),
          }, `${t('meta.warnings')} (${String(state.warnings.length)})`)
          : null,
        body,
        React.createElement('footer', { className: 'tw-footer' },
          `${t('data.local')}: `,
          dataFile.length > 0
            ? React.createElement('code', { title: dataFile }, dataFile)
            : React.createElement('span', null, '—')))),
    React.createElement('button', {
      type: 'button',
      className: 'tw-fab',
      'aria-label': t('action.new'),
      title: t('action.new'),
      onClick: openCreate,
    }, React.createElement(PlusIcon, null)),
    React.createElement('input', {
      ref: fileInputRef,
      type: 'file',
      accept: 'application/json,.json',
      hidden: true,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => { void onImportFile(event) },
    }),
    dialog !== null
      ? React.createElement(TaskDialog, {
        mode: dialog.mode,
        ...(dialog.mode === 'edit' ? { task: dialog.task } : {}),
        t,
        onCancel: () => { setDialog(null) },
        onSave: saveDraft,
      })
      : null,
    confirm !== null
      ? React.createElement(ConfirmDialog, { state: confirm, t, onCancel: () => { setConfirm(null) } })
      : null,
    backupsOpen
      ? React.createElement(BackupDialog, {
        entries: backups,
        loading: backupsLoading,
        error: backupsError,
        t,
        onClose: () => { setBackupsOpen(false) },
        onRefresh: () => { void loadBackups() },
        onRestore: requestRestoreBackup,
      })
      : null,
    pendingImport !== null
      ? React.createElement(ImportPreviewDialog, {
        mode: pendingImport.mode,
        preview: pendingImport.preview,
        t,
        onCancel: () => { setPendingImport(null) },
        onConfirm: () => { void confirmPendingImport() },
      })
      : null,
    dataInfoOpen
      ? React.createElement(DataInfoDialog, {
        dataFile,
        backupKeep: state.backupKeep,
        counts: { total: allTasks.length, board: counts.board, archive: counts.archive, trash: counts.trash },
        revision: state.file?.revision ?? 0,
        t,
        onClose: () => { setDataInfoOpen(false) },
        onCopyPath: () => { void copyDataPath() },
        onOpenBackups: () => { setDataInfoOpen(false); openBackups() },
      })
      : null,
    React.createElement(ToastView, { controller: toast, t }))
}

/** Registered panel component: keeps a render error inside the panel instead of the host tree. */
export function TaskwallPanel(props: TaskwallPageProps): React.ReactElement {
  return React.createElement(PanelErrorBoundary, { t: props.t },
    React.createElement(TaskwallPage, props))
}
