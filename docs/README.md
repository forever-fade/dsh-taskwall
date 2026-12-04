# Documentation

This directory holds the **current** project documentation. Older proposals, research notes and verification logs are intentionally not kept in the public repository; `CHANGELOG.md` and git history cover released changes.

## Current reference

| Document | Audience | Purpose |
|---|---|---|
| [../README.md](../README.md) | Users | What TaskWall is, install, usage, data, limitations |
| [../README.zh.md](../README.zh.md) | 中文用户 | Same as above, in Chinese |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Contributors / maintainers | As-built architecture: modules, commands, storage, RPC, UI, extension points |
| [CODING-STANDARDS.md](CODING-STANDARDS.md) | Contributors | TypeScript, naming, dependency direction, React, security rules, review checklist |
| [TESTING.md](TESTING.md) | Contributors / maintainers | Automated tests, manual verification, browser/Computer Use limitations |
| [RELEASING.md](RELEASING.md) | Maintainers | Versioning, build, npm packaging, GitHub release checklist |

Root conventions: [CONTRIBUTING](../CONTRIBUTING.md) · [SECURITY](../SECURITY.md) · [PRIVACY](../PRIVACY.md) · [CODE_OF_CONDUCT](../CODE_OF_CONDUCT.md) · [THIRD-PARTY-NOTICES](../THIRD-PARTY-NOTICES.md) · [CHANGELOG](../CHANGELOG.md).

## Runtime assets — do not move

These files are referenced by `locale/*.json` (`meta.detail`) and by `package.json` (`files`). Moving or renaming them breaks the plugin detail page:

| File | Used by |
|---|---|
| [DETAIL.md](DETAIL.md) | `locale/en.json` → `meta.detail` |
| [DETAIL.zh.md](DETAIL.zh.md) | `locale/zh.json` → `meta.detail` |
| [preview.svg](preview.svg) | Both detail documents |

## Maintenance rules

- Current-state documents describe the repository **as it is**, not a plan. Do not add proposals or stage reports here.
- `CHANGELOG.md` records user-visible changes per released version; use git history and pull requests for development rationale.
- Keep every relative link valid; `pnpm run check:docs` enforces this in CI.
- Nothing in this repository should contain a local absolute path, personal account data, or task data.
