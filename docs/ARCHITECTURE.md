# Architecture (as built)

> Current implementation: **1.0.0**. This document describes the repository as it is, not an earlier plan.
> Related: [Coding standards](CODING-STANDARDS.md) · [Testing](TESTING.md) · [Releasing](RELEASING.md)

## 1. What the plugin is

TaskWall is a **two-sided DeepSeek Harness bundle**:

- a **Host plugin** (Node ESM) that owns the local JSON store and exposes one owner-only HTTP route;
- a **Web Client plugin** (browser bundle) that registers a sidebar entry and a global `main` panel, and talks to the Host route with plain `fetch`;
- a **shared, dependency-free domain core** used by both sides.

No server process is added: the Host half runs inside DSH.

```text
┌──────────────────────────── DSH Host (Node) ────────────────────────────┐
│  src/host/index.ts                                                       │
│    TaskStore.open($DSH_HOME/taskwall)                                    │
│    POST /api/taskwall/rpc  (snapshot/dispatch/export/import/…)           │
└───────────────────────────────┬──────────────────────────────────────────┘
                                │ JSON over /api (Web: cookie; Desktop: dsh-app:// forward)
┌───────────────────────────────┴──────────────────────────────────────────┐
│  Web Client bundle (src/client)                                          │
│    sidebar.panellist entry + main panel                  1.0.0            │
│    page → client store → transport → /api/taskwall/rpc                  │
└──────────────────────────────────────────────────────────────────────────┘
                                │
                       $DSH_HOME/taskwall/tasks.json
```

## 2. Repository layout

```text
.
├─ src/
│  ├─ shared/          pure domain; imports only itself + standard JS
│  │  ├─ types.ts       Task / StoreFile / Command / results
│  │  ├─ commands.ts    runtime validation for commands and the RPC envelope
│  │  ├─ reducer.ts     applyCommand(state, command, now) — the only state machine
│  │  ├─ migrations.ts  parse/normalize/serialize the stored file
│  │  ├─ timeline.ts    date-only helpers, Gantt windows, drag arithmetic
│  │  ├─ stats.ts       archive/trash statistics
│  │  ├─ import.ts      merge/replace task lists
│  │  ├─ limits.ts      limits and enum values
│  │  └─ errors.ts      error codes and failure constructors
│  ├─ host/            Node side
│  │  ├─ index.ts       Cordis plugin entry: open store, register route
│  │  ├─ store.ts       TaskStore: write queue, atomic replace, backups, import/restore
│  │  ├─ rpc.ts         HTTP handler for the exact route
│  │  ├─ paths.ts       $DSH_HOME resolution and plugin config
│  │  └─ dsh.ts         minimal structural types for the Host context
│  └─ client/          browser side
│     ├─ index.tsx      ModuleLoader factory, slot registrations, locale, toast controller
│     ├─ page.tsx       page shell: tabs, search, wall/Gantt, dialogs, data menu
│     ├─ store.ts       observable client snapshot + optimistic dispatch
│     ├─ transport.ts   fetch wrapper for /api/taskwall/rpc
│     ├─ actions.ts     command builders (restore/schedule/data path)
│     ├─ prefs.ts       localStorage UI preferences only
│     ├─ toast.ts       toast controller (observable; page-level host)
│     ├─ styles.ts      CSS string using host theme tokens
│     ├─ locales.ts     zh/en UI dictionaries
│     ├─ icons.tsx      inline SVG icons
│     ├─ views/         wall.tsx, gantt.tsx
│     └─ parts/         dialogs, stats, toast host, import preview
├─ tests/              node:test tests (shared/host/client)
├─ scripts/build.mjs   esbuild: Host ESM + ModuleLoader client bundle
├─ docs/               current docs + plugin runtime assets
├─ index.js            built Host entry (committed)
├─ client.js           built client bundle (committed)
├─ cordis.patch.yml    inserts the Host plugin row
└─ package.json        bundle + client manifest, build/test scripts
```

`docs/DETAIL.md`, `docs/DETAIL.zh.md` and `docs/preview.svg` are **runtime plugin assets** referenced by `locale/*.json`; do not move them.

## 3. Dependency rules

```text
shared   → no React, no Node built-ins, no DSH imports
host     → shared + node:* only
client   → shared + React (provided by host) + browser APIs
client/dsh.ts, host/dsh.ts → the only files with host API types
tests    → any source plus node:test
```

- Host and client never import each other.
- UI components do not receive Cordis contexts; page data comes from the client store.
- All task mutations go through a `Command`; no component or RPC handler mutates task objects directly.
- `build.mjs` bundles both sides; `client.js` keeps `react` external and is wrapped in `window.__ModuleLoader__.load({ id, factory(require) })`.

## 4. Domain core

### Task and store file

```ts
type TaskPhase = 'board' | 'archive' | 'trash'
interface Task {
  id: string; title: string; notes: string
  phase: TaskPhase; done: boolean
  startAt?: string; dueAt?: string       // YYYY-MM-DD
  color?: 'amber' | 'rose' | 'mint' | 'blue' | 'violet' | 'slate'
  order: number
  createdAt: string; updatedAt: string  // UTC ISO
  completedAt?: string; archivedAt?: string; archiveReason?: 'completed' | 'cancelled'
  deletedAt?: string; previousPhase?: 'board' | 'archive'
  revision: number
}
interface StoreFile { schemaVersion: 1; app: 'dsh-taskwall'; revision: number; updatedAt: string; tasks: Task[] }
```

Invariants (enforced by the reducer and normalized on load): board implies `done=false`; archive requires `archivedAt`/`archiveReason`; trash requires `deletedAt`/`previousPhase`; `dueAt >= startAt`; revisions and container revisions are monotonic.

### Commands

`create`, `update`, `complete`, `archive`, `restore`, `trash`, `undelete`, `purge`, `emptyTrash`, `reorder`.

`applyCommand(state, command, now)` returns either `{ ok: true, state, changed }` or a structured error. It is pure; the caller injects the clock. Per-task `revision` is the optimistic-concurrency token; container commands use the store-level revision. A command whose patch changes nothing returns the same state reference.

## 5. Host side

### Plugin entry (`src/host/index.ts`)

- `inject = ['connection']`; the plugin is inactive in compositions without the Web connection service.
- Resolves the data directory (`config.dataDir` or `$DSH_HOME/taskwall`), opens the store, and registers exactly one route:

```ts
ctx.connection.fetch.register({
  path: '/api/taskwall/rpc',
  methods: ['POST'],
  requestBody: 'buffered',
  fetch: request => router(request),
})
```

- The route is an **exact Fetch route**: DSH admits only the owner Peer, so the plugin adds no auth of its own.

### Store (`src/host/store.ts`)

- Serializes all writes through one promise chain.
- Writes `tasks.json.tmp-*` with `fsync`, keeps the current file as `tasks.previous.json`, then renames the temp file.
- Writes one `backups/tasks-YYYYMMDD.json` per day on the first user-visible write (not when the plugin merely opens).
- Load order: `tasks.json` → `tasks.previous.json` → newest daily backup.
- A newer schema is rejected; an unreadable file is quarantined as `tasks.json.corrupt-<ts>.json`. If nothing is recoverable, the store is **read-only** and refuses writes.
- `importTasks` and `restoreBackup` reuse the same queue and atomic write; import previews are computed without writing.

### RPC

`POST /api/taskwall/rpc`, JSON body `{ protocolVersion: 1, method, params }`. Business errors return HTTP 200 with `{ ok: false, error: { code, message } }`; malformed envelopes return 400/413/415.

| method | purpose |
|---|---|
| `snapshot` | `{ snapshot, warnings, dataDir, backupKeep, readOnly }` |
| `dispatch` | apply one validated `Command` |
| `export` | `{ filename, json }` |
| `import` | merge/replace an exported file |
| `inspectImport` | same validation, returns counts without writing |
| `backups` | list daily backups `{ name, date, bytes }` |
| `restoreBackup` | replace current data with one backup |

## 6. Web Client

### Registration (`src/client/index.tsx`)

- `inject = ['slots', 'locale']`.
- Registers locale dictionaries (namespace `taskwall`), a `<style data-plugin>` stylesheet, a `sidebar.panellist` entry (`id: taskwall`, `order: 20`) and the `main` panel (`key: taskwall`).
- The page receives `{ store, toast, t }` through slot `inject`; the page does not see Cordis.

### Data flow

1. `TaskwallStore.refresh()` calls `snapshot` and republishes an observable state.
2. A UI action builds a `Command` (see `actions.ts`) and calls `store.dispatch`.
3. The store applies the same pure reducer optimistically, serializes mutations, then calls `dispatch`; the Host snapshot replaces local state on success.
4. Failures restore the previous snapshot; conflicts trigger a refresh; `TaskDialog` closes on conflict.
5. The store never stores separate archive/trash copies: all three phases live in one snapshot.

### UI

- `page.tsx`: header (title, view switch, Data menu), region tabs, search, statistics row, content, dialogs, FAB, toast.
- `views/wall.tsx`: sticky-note cards; complete/archive/trash/restore/purge actions.
- `views/gantt.tsx`: read-only for archive/trash; board bars are draggable via global pointer listeners; day/week/month scale; completed/cancelled/deleted markers; today line; legend.
- Theme: host `--dsw-alias-*` tokens plus a light/dark sticky palette. All visible strings go through `locales.ts`.
- Keyboard: `/` search, `n` new task, `Ctrl/⌘+Z` undo toast, `Esc` closes dialogs.
- Preferences (`prefs.ts`): view per region, sort order, Gantt scale; stored in `localStorage`; no task content.

## 7. Security and privacy

- No network requests; `fetch` is only used for the local `/api/taskwall/rpc`.
- Task text renders as React text nodes; no `innerHTML`, no Markdown/HTML rendering.
- Request body limits: 24 MiB envelope, 8 MiB import payload; command and import validation on the Host.
- Data stays under `$DSH_HOME/taskwall/` unless `config.dataDir` is set explicitly.
- See [SECURITY.md](../SECURITY.md) and [PRIVACY.md](../PRIVACY.md).

## 8. Extension points

| Need | Add |
|---|---|
| New field (tags, priority) | `shared/types.ts` field + `commands.ts` validation + `reducer.ts` normalization; UI; tests. Optional fields do not require a schema bump. |
| New mutation | `Command` variant + reducer branch + validation + `actions.ts` helper; RPC `dispatch` is unchanged. |
| New view | component under `client/views/` + `page.tsx` switch + locale labels. |
| New persistence backend | replace `TaskStore` file IO behind its public methods; the RPC and client are unchanged. |
| New shell (Web/Tauri) | reuse `shared/`, `client/views`, `client/parts`, `client/store`; replace transport + storage. |
| Import/export format | `migrations.ts` owns the store parser; `import.ts` owns merge semantics. |

## 9. Compatibility

- Tested against DSH Desktop `0.2.2-rc.5`; slot and connection APIs are version-sensitive.
- The Host half needs a DSH restart after updates; the client bundle needs a page refresh.
- Data format is `schemaVersion: 1`; newer files are refused rather than downgraded.

## 10. Architecture decisions

| # | Decision | Why |
|---|---|---|
| A1 | Host + client bundle, local JSON file | Durable, backup-friendly, usable by future agent tools |
| A2 | Exact Fetch route instead of generated Remote | External bundles cannot run DSH codegen; built-in `/api` interceptor is taken |
| A3 | One `Command`/reducer write path | Undo, UI, import and future tools share semantics |
| A4 | One `tasks.json` for all phases | Phase moves stay atomic; split files would need cross-file journaling |
| A5 | Zero runtime dependencies | Minimal supply chain and no license surface |
| A6 | Page-level toast, not shell overlay | Overlay registration did not render reliably in the tested page; page-level host is verifiable |
| A7 | Store JSON, not SQLite | Personal task volumes, human-readable backup, zero native deps |
