/** UI-only preferences (view and sort). Never stores task content. */

export type Region = 'board' | 'archive' | 'trash'
export type ViewMode = 'wall' | 'gantt'
export type SortMode = 'updated' | 'created' | 'due'
export type GanttScale = 'day' | 'week' | 'month'

export interface UiPrefs {
  views: Record<Region, ViewMode>
  sort: SortMode
  ganttScale: GanttScale
}

const KEY = 'taskwall.ui.prefs.v1'

export const DEFAULT_PREFS: UiPrefs = {
  views: { board: 'wall', archive: 'wall', trash: 'wall' },
  sort: 'updated',
  ganttScale: 'day',
}

function isView(value: unknown): value is ViewMode {
  return value === 'wall' || value === 'gantt'
}

function isSort(value: unknown): value is SortMode {
  return value === 'updated' || value === 'created' || value === 'due'
}

function isScale(value: unknown): value is GanttScale {
  return value === 'day' || value === 'week' || value === 'month'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Normalize unknown stored JSON into valid preferences. */
export function normalizePrefs(raw: unknown): UiPrefs {
  if (!isRecord(raw)) return DEFAULT_PREFS
  const views = isRecord(raw.views) ? raw.views : {}
  const normalizedViews: Record<Region, ViewMode> = {
    board: isView(views.board) ? views.board : 'wall',
    archive: isView(views.archive) ? views.archive : 'wall',
    trash: isView(views.trash) ? views.trash : 'wall',
  }
  return {
    views: normalizedViews,
    sort: isSort(raw.sort) ? raw.sort : 'updated',
    ganttScale: isScale(raw.ganttScale) ? raw.ganttScale : 'day',
  }
}

/** Load preferences; storage failures fall back to defaults. */
export function loadPrefs(): UiPrefs {
  try {
    const text = globalThis.localStorage?.getItem(KEY)
    if (text === null || text === undefined) return DEFAULT_PREFS
    return normalizePrefs(JSON.parse(text))
  } catch {
    return DEFAULT_PREFS
  }
}

/** Persist preferences; storage failures are ignored (the UI keeps working in memory). */
export function savePrefs(prefs: UiPrefs): void {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(prefs))
  } catch {
    // Private mode or a full quota: preferences are optional.
  }
}
