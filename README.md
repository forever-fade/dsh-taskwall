# TaskWall · 任务墙

[![CI](https://github.com/forever-fade/dsh-taskwall/actions/workflows/ci.yml/badge.svg)](https://github.com/forever-fade/dsh-taskwall/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**A local-first work-task manager for DeepSeek Harness.** It adds a **TaskWall** page next to *Plugins* and *Automation tasks*, with a search bar, quick creation, a sticky-note wall, an interactive Gantt chart, archive and trash — all stored in one local JSON file.

English | [中文](README.zh.md)

![TaskWall preview: a sticky-note wall and a Gantt timeline with archive statistics](docs/preview.svg)

## Features

- **Global panel** in the left navigation, beside Plugins and Automation tasks; no session required.
- **Sticky-note wall**: title, notes, start/due dates, six colors; complete, archive, delete; five-second undo (`Ctrl/⌘+Z`) and undo toast that pauses on hover.
- **Interactive Gantt**: drag a bar to reschedule, drag either edge to resize, click/double-click to edit, day/week/month scales, today line, and completion/cancellation/deletion markers for archive and trash.
- **Archive and Trash**: both support the wall and Gantt views plus statistics; trash is **never purged automatically** — only explicit “delete permanently” or “empty trash” removes data.
- **Search and organization**: search the current region, sort by update/created/due, remember the view per region.
- **Data menu**: export the full store as JSON, import with preview and merge/replace, restore from daily backups, and inspect the data path/counts.
- **Local-first and auditable**: no network requests, no telemetry, no third-party runtime dependencies; task text is rendered as plain text, never HTML.

## Install

Requirements: **Node.js 24**, **pnpm 11**, and a DSH Desktop installation (tested with `0.2.2-rc.5`). The plugin is not yet published to npm.

```powershell
git clone https://github.com/forever-fade/dsh-taskwall.git
cd dsh-taskwall
pnpm install
pnpm run build
```

Then in DSH open **Plugins → Add plugin**, choose the cloned directory, and enable the bundle. Restart DSH after a Host-side update; refresh the Web page after a client-side update. The sidebar should show **TaskWall (任务墙)** next to **Plugins** and **Automation tasks**.

To install a future release from npm, use the Plugins page once `dsh-taskwall` is published.

## Usage

- Click **+** at the bottom-right to create a task; click a note to edit it.
- **Complete** archives the task; **Delete** moves it to Trash; both offer an undo toast.
- Switch regions with the tabs (**In progress / Archive / Trash**), and views with **Sticky wall / Gantt**.
- The **Data** menu in the header contains export, import (merge/replace with preview), daily-backup restore, and a data/backup summary.
- Keyboard: `/` focuses search, `n` creates a task, `Ctrl/⌘+Enter` saves, `Esc` closes dialogs, `Ctrl/⌘+Z` undoes the last toast action.

## Your data

Data lives in `$DSH_HOME/taskwall/tasks.json` (default `%USERPROFILE%\.dsh\taskwall\tasks.json` on Windows):

- `tasks.json` — current tasks in all three phases;
- `tasks.previous.json` — the previous version, kept for recovery;
- `backups/tasks-YYYYMMDD.json` — one daily backup.

The exact path is shown in the page footer and in **Data → Data & backups**. Uninstalling the plugin does **not** delete this folder. See [PRIVACY.md](PRIVACY.md) for details; exporting JSON is a complete backup.

## Status and limitations

- Version **1.0.0**. GitHub repository: <https://github.com/forever-fade/dsh-taskwall>.
- Install from source as above; an npm release is planned from this repository.
- V1 intentionally has **no** tags, priorities, subtasks, recurring tasks, reminders, collaboration, cloud sync, or AI tools.
- Drag/reschedule is available for in-progress tasks; archive and trash Gantt views are read-only. No dependency lines yet.
- Data is plaintext JSON; use disk encryption if the machine is shared.
- The plugin targets DSH Desktop `0.2.2-rc.5`; slot/connection APIs may change in later DSH versions.

## Development

```powershell
pnpm install
pnpm run typecheck
pnpm run build      # generates index.js (Host) and client.js (Web bundle)
pnpm test
pnpm run check:docs
```

Start with [docs/README.md](docs/README.md). Architecture, coding standards, testing and release steps are kept separate:

- [Architecture](docs/ARCHITECTURE.md) — as-built modules, commands, storage, RPC, UI.
- [Coding standards](docs/CODING-STANDARDS.md) — required style and security rules.
- [Testing](docs/TESTING.md) — automated checks and manual verification.
- [Releasing](docs/RELEASING.md) — versioning and publish checklist.
- [CHANGELOG](CHANGELOG.md) — user-visible changes per version.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). For security issues use the private advisory flow described in [SECURITY.md](SECURITY.md), not a public issue.

## License

MIT — see [LICENSE](LICENSE). `icon.svg` and `docs/preview.svg` are original artwork under the same license.
