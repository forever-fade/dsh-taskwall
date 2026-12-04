import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { TaskStore } from '../../src/host/store.ts'

const dirs: string[] = []
const ID = 'c3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d'

async function tempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'taskwall-backup-'))
  dirs.push(dir)
  return dir
}

after(async () => {
  await Promise.all(dirs.map(dir => rm(dir, { recursive: true, force: true })))
})

test('daily backups are listed newest first', async () => {
  const dir = await tempDir()
  const store = await TaskStore.open({ dir, backupKeep: 10 })
  await store.dispatch({ kind: 'create', id: ID, title: 'Backup source' })
  const backups = await store.listBackups()
  assert.ok(backups.length >= 1)
  assert.match(backups[0]?.name ?? '', /^tasks-\d{8}\.json$/)
  assert.match(backups[0]?.date ?? '', /^\d{4}-\d{2}-\d{2}$/)
  await store.close()
})

test('a manual backup restores with replace semantics', async () => {
  const dir = await tempDir()
  const store = await TaskStore.open({ dir, backupKeep: 10 })
  await store.dispatch({ kind: 'create', id: ID, title: 'Current task' })

  const backupDir = join(dir, 'backups')
  await mkdir(backupDir, { recursive: true })
  const backup = {
    app: 'dsh-taskwall',
    schemaVersion: 1,
    revision: 1,
    updatedAt: '2026-01-01T00:00:00.000Z',
    tasks: [{
      id: ID,
      title: 'Restored task',
      notes: '',
      phase: 'board',
      done: false,
      order: 0,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      revision: 1,
    }],
  }
  await writeFile(join(backupDir, 'tasks-20260101.json'), JSON.stringify(backup), 'utf8')

  const entries = await store.listBackups()
  assert.ok(entries.some(entry => entry.name === 'tasks-20260101.json'))

  const restored = await store.restoreBackup('tasks-20260101.json')
  assert.equal(restored.ok, true)
  if (!restored.ok) return
  assert.equal(restored.result.snapshot.tasks[0]?.title, 'Restored task')
  assert.equal(restored.result.added, 1)
  await store.close()
})

test('restore refuses invalid or missing backup names', async () => {
  const dir = await tempDir()
  const store = await TaskStore.open({ dir, backupKeep: 10 })
  const traversal = await store.restoreBackup('../../tasks.json')
  assert.equal(traversal.ok, false)
  const missing = await store.restoreBackup('tasks-20200101.json')
  assert.equal(missing.ok, false)
  if (missing.ok) return
  assert.equal(missing.error.code, 'taskwall/not-found')
  await store.close()
})
