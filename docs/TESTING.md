# Testing and verification

## Automated checks

```powershell
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm run build
pnpm test
pnpm run check:docs
```

`pnpm test` runs 67 Node tests covering:

- command validation and the reducer state machine (create, complete, archive, restore, trash, undelete, purge, empty-trash, reorder, conflicts, no-op updates);
- schema parsing/migration behavior, invalid dates, duplicate ids, foreign files and app markers;
- JSON store persistence, previous-file backup, daily backups, quarantine/read-only protection and import merge/replace;
- RPC envelope and method validation, import preview without writes, backup listing/restore;
- calendar/Gantt helpers (date validation, ranges, drag arithmetic, marker-aware windows);
- the built Host entry (`index.js`) and the built client factory (`client.js`, slot registration).

CI runs the same steps on Ubuntu and Windows with Node 24; it also checks that committed `index.js`/`client.js` match a fresh build and that relative documentation links resolve.

## Manual verification

The plugin is a DSH Web Client plugin; the Host half must be loaded by DSH.

1. Build with `pnpm run build`.
2. Install the bundle directory in **Plugins → Add plugin** (or reinstall the existing local bundle).
3. If the Host half changed, restart DSH; refresh the Web page for client changes.
4. The sidebar should show **TaskWall** next to **Plugins** and **Automation tasks**; the page footer shows the data file path.

Smoke checklist:

- [ ] Create a task with the `+` button; it appears on the wall; `%USERPROFILE%\.dsh\taskwall\tasks.json` exists and contains it.
- [ ] Complete a task: it moves to Archive, counts update, toast offers Undo (5 seconds, `Ctrl/⌘+Z` also works); hover pauses the toast timer.
- [ ] Delete a task: it moves to Trash; Restore brings it back; purge/empty trash asks for confirmation.
- [ ] Search filters title and notes in the current region; the empty state shows the query and a clear action.
- [ ] Archive/Trash statistics cards render; switching to Gantt keeps them.
- [ ] Gantt: drag a bar to move it; drag either edge to resize; click/double-click opens the editor without changing dates.
- [ ] Gantt scale buttons (Day/Week/Month) change label density and scroll horizontally; archive/trash markers are visible and read-only.
- [ ] Data menu: export downloads JSON; import shows a preview and only writes after confirmation; restore from a daily backup asks for confirmation and keeps `tasks.previous.json`.
- [ ] Data & backups dialog shows the path, copy button, counts, revision and backup retention.
- [ ] Light and dark themes are readable; Chinese and English strings render without missing keys; no console errors.

## Browser and Computer Use

TaskWall's own verification does **not** depend on browser automation. In DSH:

- **Browser panel**: on Desktop, `Ctrl+T` (macOS `Cmd+T`) opens the right-sidebar Browser page, or use the Browser card in the right-sidebar guide. It accepts HTTP(S) only and is user-facing, not an agent automation surface.
- **Document Preview** handles local files.
- **Computer Use** is macOS-only in DSH `0.2.2-rc.5`; Windows hosts cannot enable it (the bundle reports `unsupported-platform`).

The project's agent sessions therefore verify behavior through unit/integration tests, the Host log, the JSON data file and manual user checks. This is a deliberate limit, not a missing test layer.

## Failure diagnostics

- Data path: shown in the page footer and in **Data → Data & backups**.
- Corrupt/unreadable data: the Host quarantines `tasks.json` as `tasks.json.corrupt-<timestamp>.json` and may enter read-only mode; check warnings in the page banner and `tasks.previous.json` / `backups/tasks-YYYYMMDD.json`.
- Import/export failures: the page reports an error code; inspect the file is valid JSON with `"app": "dsh-taskwall"` and a supported `schemaVersion`.
- Host changes not visible: restart DSH. Client changes not visible: refresh the page.
