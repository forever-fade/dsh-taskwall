import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { TaskStore } from '../../src/host/store.ts'

const dirs: string[] = []

async function tempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'taskwall-store-'))
  dirs.push(dir)
  return dir
}

after(async () => {
  await Promise.all(dirs.map(dir => rm(dir, { recursive: true, force: true })))
})

const ID = 'b3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d'

test('a created task persists and survives reopening the store', async () => {
  const dir = await tempDir()
  const store = await TaskStore.open({ dir, backupKeep: 10 })
  const created = await store.dispatch({ kind: 'create', id: ID, title: 'Persist me', notes: 'body' })
  assert.equal(created.ok, true)
  await store.close()

  const file = JSON.parse(await readFile(join(dir, 'tasks.json'), 'utf8')) as { tasks: { title: string }[] }
  assert.equal(file.tasks.length, 1)
  assert.equal(file.tasks[0]?.title, 'Persist me')

  const reopened = await TaskStore.open({ dir, backupKeep: 10 })
  assert.equal(reopened.getSnapshot().snapshot.tasks.length, 1)
  await reopened.close()
})

test('the previous copy is kept after a second write', async () => {
  const dir = await tempDir()
  const store = await TaskStore.open({ dir, backupKeep: 10 })
  await store.dispatch({ kind: 'create', id: ID, title: 'First' })
  await store.dispatch({ kind: 'complete', id: ID, baseRevision: 1 })
  await store.close()
  const previous = JSON.parse(await readFile(join(dir, 'tasks.previous.json'), 'utf8')) as { tasks: { phase: string }[] }
  assert.equal(previous.tasks[0]?.phase, 'board')
})

test('a corrupt main file falls back to the previous copy', async () => {
  const dir = await tempDir()
  const store = await TaskStore.open({ dir, backupKeep: 10 })
  await store.dispatch({ kind: 'create', id: ID, title: 'Recovered' })
  await store.dispatch({ kind: 'complete', id: ID, baseRevision: 1 })
  await store.close()

  const { writeFile } = await import('node:fs/promises')
  await writeFile(join(dir, 'tasks.json'), '{ not json', 'utf8')
  const reopened = await TaskStore.open({ dir, backupKeep: 10 })
  const snapshot = reopened.getSnapshot()
  assert.equal(snapshot.snapshot.tasks.length, 1)
  assert.ok(snapshot.warnings.some(warning => warning.includes('previous')))
  await reopened.close()
})

test('an unsupported store version refuses to open instead of overwriting it', async () => {
  const dir = await tempDir()
  const { writeFile } = await import('node:fs/promises')
  await writeFile(join(dir, 'tasks.json'), JSON.stringify({ app: 'dsh-taskwall', schemaVersion: 99, tasks: [] }), 'utf8')
  await assert.rejects(() => TaskStore.open({ dir, backupKeep: 10 }), /newer/i)
})

test('a corrupt main file with no previous copy is quarantined and the store becomes read-only', async () => {
  const dir = await tempDir()
  const { readdir, writeFile } = await import('node:fs/promises')
  await writeFile(join(dir, 'tasks.json'), '{ broken', 'utf8')
  const store = await TaskStore.open({ dir, backupKeep: 10 })
  const snapshot = store.getSnapshot()
  assert.ok(snapshot.warnings.some(warning => warning.includes('moved')))
  assert.equal(snapshot.readOnly, true)
  const names = await readdir(dir)
  assert.ok(names.some(name => name.startsWith('tasks.json.corrupt-')))
  const write = await store.dispatch({ kind: 'create', id: ID, title: 'Blocked' })
  assert.equal(write.ok, false)
  if (write.ok) return
  assert.equal(write.error.code, 'taskwall/io-error')
  await store.close()
})

test('a valid daily backup restores a corrupt store', async () => {
  const dir = await tempDir()
  const { mkdir, writeFile } = await import('node:fs/promises')
  const backupDir = join(dir, 'backups')
  await mkdir(backupDir, { recursive: true })
  const backup = {
    app: 'dsh-taskwall',
    schemaVersion: 1,
    revision: 2,
    updatedAt: '2026-12-01T00:00:00.000Z',
    tasks: [{
      id: ID,
      title: 'From backup',
      notes: '',
      phase: 'board',
      done: false,
      order: 0,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
      revision: 1,
    }],
  }
  await writeFile(join(backupDir, 'tasks-20261201.json'), JSON.stringify(backup), 'utf8')
  await writeFile(join(dir, 'tasks.json'), '{ broken', 'utf8')
  const store = await TaskStore.open({ dir, backupKeep: 10 })
  assert.equal(store.getSnapshot().snapshot.tasks[0]?.title, 'From backup')
  assert.equal(store.getSnapshot().readOnly, false)
  await store.close()
})

test('a rejected command does not change the stored state', async () => {
  const dir = await tempDir()
  const store = await TaskStore.open({ dir, backupKeep: 10 })
  const rejected = await store.dispatch({ kind: 'complete', id: ID, baseRevision: 1 })
  assert.equal(rejected.ok, false)
  if (rejected.ok) return
  assert.equal(rejected.error.code, 'taskwall/not-found')
  assert.equal(store.getSnapshot().snapshot.tasks.length, 0)
  await store.close()
})
