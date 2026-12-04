## What changed

<!-- One or two paragraphs: the problem and the change. -->

## How it was verified

- [ ] `pnpm run typecheck`
- [ ] `pnpm run build`
- [ ] `pnpm test`
- [ ] `pnpm run check:docs`
- [ ] Manual DSH check (describe: light/dark, zh/en, wall/Gantt, import/backup where relevant)

## Checklist

- [ ] State changes go through a `Command` and the reducer
- [ ] No new runtime dependency, network call, `eval`, or HTML injection
- [ ] User-visible text has zh/en keys
- [ ] Current-state docs updated; frozen history left untouched
- [ ] `CHANGELOG.md` updated for user-visible changes
- [ ] No task data, tokens, or personal paths in the diff
