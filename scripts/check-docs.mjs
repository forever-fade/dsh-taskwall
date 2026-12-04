/** Verify relative documentation links in the current docs; fail on missing targets or local absolute paths. */

import { readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const files = [
  'README.md',
  'README.zh.md',
  'CONTRIBUTING.md',
  'SECURITY.md',
  'PRIVACY.md',
  'CODE_OF_CONDUCT.md',
  'THIRD-PARTY-NOTICES.md',
  'CHANGELOG.md',
  'docs/README.md',
  'docs/ARCHITECTURE.md',
  'docs/CODING-STANDARDS.md',
  'docs/TESTING.md',
  'docs/RELEASING.md',
]

const linkPattern = /\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g
const absolutePathPattern = /C:\\Users\\|D:\\deepseek harness|D:\\DSH/
let failed = false
let checked = 0

for (const relative of files) {
  const file = join(root, relative)
  let text
  try {
    text = await readFile(file, 'utf8')
  } catch (error) {
    console.error(`cannot read ${relative}: ${error instanceof Error ? error.message : String(error)}`)
    failed = true
    continue
  }
  if (absolutePathPattern.test(text)) {
    console.error(`${relative}: contains a local absolute path; sanitize it before publishing`)
    failed = true
  }
  for (const match of text.matchAll(linkPattern)) {
    const raw = match[1]
    if (raw === undefined) continue
    if (raw.startsWith('http:') || raw.startsWith('https:') || raw.startsWith('mailto:') || raw.startsWith('#')) continue
    const target = decodeURIComponent(raw.split('#', 1)[0]?.split('?', 1)[0] ?? '')
    if (target.length === 0) continue
    const resolved = target.startsWith('/') ? join(root, target.slice(1)) : resolve(dirname(file), target)
    checked += 1
    try {
      await readFile(resolved)
    } catch {
      // A directory link is valid if it exists.
      const { stat } = await import('node:fs/promises')
      try {
        const info = await stat(resolved)
        if (!info.isDirectory()) throw new Error('not a file or directory')
      } catch {
        console.error(`${relative}: missing link target ${raw}`)
        failed = true
      }
    }
  }
}

if (failed) {
  console.error('documentation check failed')
  process.exit(1)
}
console.log(`documentation check passed (${String(checked)} relative links in ${String(files.length)} documents)`)
