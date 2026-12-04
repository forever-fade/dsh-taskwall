# Security policy

## Supported versions

| Version | Supported |
|---|---|
| 0.6.x | ✅ |
| < 0.6 | ❌ |

## Reporting a vulnerability

Please do **not** open a public issue for a security problem. Report it privately through the repository's **Security → Advisories → Report a vulnerability** flow (GitHub private vulnerability reporting). Include affected version, reproduction steps, and impact.

## Security model

- Task data is stored locally at `$DSH_HOME/taskwall/tasks.json`; the plugin makes no network requests and contains no telemetry.
- The Host exposes exactly one HTTP route, `POST /api/taskwall/rpc`, registered through DSH's exact Fetch route API. DSH admits only the owner Peer; the plugin does not add its own authentication.
- Requests are size-limited, schema-validated, and command-whitelisted. Imported files are re-validated against the TaskWall app marker, schema version, task limits, and field rules before any write.
- Writes use a temporary file plus atomic rename; the previous file and daily backups are retained. An unreadable or newer-schema file is not overwritten: it is quarantined or the store becomes read-only.
- The Web UI renders task text as React text nodes; it never uses `innerHTML` or a Markdown/HTML renderer for task content.
- The plugin does not ask for or store credentials. It does not execute commands or load remote resources.

## Scope

Reports about DSH itself, Electron, or third-party packages should go to their own projects. Reports about this plugin's storage, RPC validation, import handling, or UI injection behavior are in scope.
