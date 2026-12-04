# Releasing

## Versioning

- SemVer: `MAJOR` for incompatible data/protocol changes, `MINOR` for features, `PATCH` for fixes.
- Development milestones (M1…M5) are not product versions and should not appear in the README or npm versions.
- Bump `package.json` version and add a matching `CHANGELOG.md` section in the same pull request.

## Pre-release checklist

- [ ] Clean working tree; all changes committed.
- [ ] `pnpm install --frozen-lockfile`
- [ ] `pnpm run typecheck`
- [ ] `pnpm run build`
- [ ] `pnpm test`
- [ ] `pnpm run check:docs`
- [ ] `git diff --exit-code -- index.js client.js` (build artifacts match sources)
- [ ] `npm pack --dry-run` and inspect the file list. The package must include `index.js`, `client.js`, `cordis.patch.yml`, `locale/*.json`, `docs/DETAIL.md`, `docs/DETAIL.zh.md`, `docs/preview.svg`, `icon.svg`, `README*`, `LICENSE`.
- [ ] Manual smoke test from [TESTING.md](TESTING.md) on a clean DSH profile.
- [ ] Update README/version references and the plugin detail text if behavior changed.

## Publish to npm

```powershell
npm login
npm publish --access public
```

- The package name is `dsh-taskwall` (confirm availability before first publish).
- The `files` allowlist in `package.json` controls the artifact; do not publish `src/`, `tests/`, `node_modules/`, or local data.
- After publishing, verify `npm view dsh-taskwall version` and install it in a fresh DSH profile.

## GitHub release

1. Create an annotated tag: `git tag -a vX.Y.Z -m "TaskWall vX.Y.Z"`.
2. Push the tag and create a GitHub Release with the CHANGELOG section as notes.
3. Attach the npm package tarball or a source archive if useful.
4. Verify the README badge and the plugin detail page from the installed release.

## CI workflow scope

The repository workflow `.github/workflows/ci.yml` can be added or updated only by a token with the GitHub `workflow` scope. If a tooling token lacks that scope, add the file through the GitHub web UI or refresh the scope (`gh auth refresh -s workflow`). This is a GitHub permission rule, not a plugin restriction.

## Post-release

- [ ] Open a new `Unreleased` section in `CHANGELOG.md`.
- [ ] Check the release data format still loads in the previous version (when compatible) and document migration if not.
- [ ] Check the release data format still loads in the previous version (when compatible) and document migration if not.
