# Contributing to TaskWall

Thanks for trying TaskWall. It is a local-first DeepSeek Harness plugin; contributions usually focus on correctness, privacy and UI clarity rather than scale.

## Requirements

- Node.js **24** (the tested target and CI version)
- pnpm **11** (`corepack enable` or install pnpm)
- DeepSeek Harness Desktop `0.2.2-rc.5` for manual plugin checks (not required for unit work)

## Development

```powershell
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm run build      # generates index.js (Host) and client.js (Web bundle)
pnpm test
pnpm run check:docs
```

Read [docs/README.md](docs/README.md) first. The documents have separate jobs:

- [Architecture](docs/ARCHITECTURE.md) — as-built modules, commands, storage, RPC and UI.
- [Coding standards](docs/CODING-STANDARDS.md) — required style and security rules.
- [Testing](docs/TESTING.md) — automated checks and manual verification.
- [Releasing](docs/RELEASING.md) — versioning and publish steps.

To try the plugin in DSH: **Plugins → Add plugin** and choose this directory, then enable the bundle. Data lives in `$DSH_HOME/taskwall/tasks.json`; uninstalling does not delete it.

## What to change

- Keep `src/shared` free of React, Node built-ins and DSH imports.
- All mutations go through a `Command` and the pure reducer; never write task files or mutate task objects directly.
- Add tests for behavior changes; validation, storage recovery and date logic must stay covered.
- Do not add runtime dependencies without prior discussion; the plugin intentionally ships with none.
- Never add network calls, telemetry, `eval` or HTML injection.
- Keep current-state docs current and remove completed plans from the public docs instead of archiving them.

## Commit and pull request

- Use Conventional Commits, for example `feat(gantt): drag to reschedule` or `fix(store): keep the previous file on failed replace`.
- Keep a PR focused; describe what changed, why, and how you verified it (commands and manual checks).
- Update `CHANGELOG.md` for user-visible changes and the relevant document for architecture or behavior changes.
- Check UI changes in light and dark themes and, when possible, in Chinese and English.

By participating you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).
