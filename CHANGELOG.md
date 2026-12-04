# Changelog

All notable user-visible changes to TaskWall are documented here.

## [Unreleased]

## [1.0.0] — 2026-12-04

First public release.

### Added

- Global TaskWall panel beside Plugins and Automation tasks.
- Sticky-note wall and interactive Gantt (drag/resize, day/week/month scales, archive/trash markers, legend).
- Archive and trash with statistics; manual-only trash purge; five-second undo and `Ctrl/⌘+Z`.
- Search, sorting, per-region view preferences, light/dark palette, Chinese and English UI.
- Data menu: export JSON, import preview with merge/replace, daily backup restore, data path and backup information.
- Local-first JSON store with atomic writes, previous copy, daily backups, quarantine/read-only recovery, and owner-only RPC.
- CI, documentation index, architecture/standards/testing/releasing docs, issue and PR templates.

## [0.6.0] — 2026-12-04

### Added

- Import preview before writing: the Host validates the file and reports added / updated / skipped counts.
- Data & backups dialog: data path with copy button, task counts, data revision and configured daily-backup retention.
- Host snapshot reports `backupKeep`; RPC `inspectImport` computes counts without writing.

## [0.5.0] — 2026-12-04

### Added

- Data menu: export full JSON, import with merge or replace, restore from daily backups.
- Import merge keeps local-only tasks and takes the newer revision per id; replace requires confirmation and keeps the previous file.
- Backup restore lists date/size and keeps the current file as `tasks.previous.json`.

## [0.4.0] — 2026-12-03

### Added

- Gantt day/week/month scales with horizontal scrolling and saved preference.
- Time window includes completion/archival/deletion instants, keeping archive/trash markers visible.
- Gantt row labels open the editor; archive/trash show read-only hints.

## [0.3.1] — 2026-12-03

### Fixed

- Gantt drag rewritten with global pointer listeners and a movement threshold: bars move freely, edge handles resize, and click/double-click no longer change dates.
- Restored the page-level undo toast; drag saves and task actions show it again; `Ctrl/⌘+Z` and hover pause work.
- Unscheduled chips explain that tasks without dates can be clicked to add them.

## [0.3.0] — 2026-12-03

### Added

- Interactive Gantt: drag to reschedule, drag edges to resize, click to edit.
- Archive/trash timeline markers, today line and legend; unscheduled tasks open the editor.
- App-level toast controller with `Ctrl/⌘+Z` undo.

## [0.2.0] — 2026-12-03

### Added

- Archive statistics (total, completed/cancelled, last 7 days, completion rate, average completion time).
- Trash statistics (total, latest deletion, from archive).
- Region-aware search placeholder and search empty state with clear action.
- Archive/deleted date badges; accessible action names.
- Per-region view and sort preferences in localStorage; toast pause on hover/focus.

## [0.1.0] — 2026-12-03

### Added

- DSH Host plugin with local JSON store, serialized writes, atomic replacement, previous-copy and daily backups.
- Exact owner-only Fetch route `POST /api/taskwall/rpc` (`snapshot`, `dispatch`, `export`).
- Shared pure core: task types, commands, reducer, validation, migrations, calendar/Gantt helpers.
- Web plugin: sidebar entry, global panel, sticky wall, archive/trash tabs, search, create/edit dialog, undo toast, light/dark palette.
- Unit/integration tests for reducer, timeline, store, RPC, built Host entry and client factory.
