# Third-party notices

TaskWall ships **no runtime dependencies**. React is provided by the DeepSeek Harness Web Client and is not bundled by this plugin.

## Development dependencies

| Package | Version | License | Use |
|---|---|---|---|
| esbuild | 0.28.x | MIT | Bundles `index.js` and `client.js` |
| TypeScript | 7.x | Apache-2.0 | Type checking |
| @types/node | 26.x | MIT | Node type definitions |
| @types/react | 19.x | MIT | React type definitions |

These development dependencies are not distributed in the built plugin. Their license texts are available in their respective packages (`node_modules/<package>/LICENSE` or the package manifest).

## Artwork and documentation

- `icon.svg` and `docs/preview.svg`: original artwork created for this project, licensed under the same MIT license as the project.
- Product names and trademarks remain the property of their owners; references to DeepSeek Harness describe compatibility, not affiliation.

If a future contribution adds a third-party runtime component, add it here with source, version, license, and modifications, and verify the license is compatible with MIT distribution.
