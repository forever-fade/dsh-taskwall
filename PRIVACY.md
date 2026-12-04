# Privacy

TaskWall is local-first by design. This page describes exactly what it stores and what it does not do.

## What is stored

- Task data: title, notes, status, start/due dates, color, timestamps and revisions.
- Location: `$DSH_HOME/taskwall/tasks.json` (default `~/.dsh/taskwall/tasks.json` on Windows: `%USERPROFILE%\.dsh\taskwall\tasks.json`).
- Backups: `tasks.previous.json` beside the data file, and `backups/tasks-YYYYMMDD.json` for daily backups.
- UI preferences: viewed region, sticky-wall/Gantt choice, Gantt scale and sort order, stored in the browser's `localStorage` under `taskwall.ui.prefs.v1`. They contain no task content.

The page footer and **Data → Data & backups** show the exact data file path.

## What is not done

- No network requests. The only network call is to the local DSH Host route `/api/taskwall/rpc`; nothing is sent to DeepSeek or any third party.
- No telemetry, analytics, crash reporting, ads, or remote fonts/images.
- No credentials, tokens, or device identifiers are read or stored.
- Task text is never rendered as HTML or Markdown.

## Deleting data

- Removing a task moves it to the in-plugin trash; only **Delete permanently** or **Empty trash** removes it from the file.
- Uninstalling the plugin does not delete the data folder. Delete `$DSH_HOME/taskwall/` manually when you no longer want the data.
- Export JSON before deleting the folder if you want a backup.

## Backups and exports

Exports are plain JSON written wherever your browser saves downloads. They contain task text and timestamps. Treat exported files with the same care as the data file, and store them on encrypted media when appropriate.
