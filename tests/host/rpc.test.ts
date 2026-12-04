import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { createRpcRouter } from '../../src/host/rpc.ts'
import { TaskStore } from '../../src/host/store.ts'

const dirs: string[] = []
const ID = 'b3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d'

async function fixture() {
  const dir = await mkdtemp(join(tmpdir(), 'taskwall-rpc-'))
  dirs.push(dir)
  const store = await TaskStore.open({ dir, backupKeep: 10 })
  const route = createRpcRouter(store)
  return { store, route }
}

function post(route: (request: Request) => Promise<Response>, body: unknown, contentType = 'application/json'): Promise<Response> {
  return route(new Request('http://127.0.0.1/api/taskwall/rpc', {
    method: 'POST',
    headers: { 'content-type': contentType },
    body: JSON.stringify(body),
  }))
}

after(async () => {
  await Promise.all(dirs.map(dir => rm(dir, { recursive: true, force: true })))
})

test('snapshot returns an empty store', async () => {
  const { route, store } = await fixture()
  const response = await post(route, { protocolVersion: 1, method: 'snapshot', params: {} })
  assert.equal(response.status, 200)
  const body = await response.json() as { ok: boolean; result: { backupKeep: number; snapshot: { tasks: unknown[] } } }
  assert.equal(body.ok, true)
  assert.equal(body.result.snapshot.tasks.length, 0)
  assert.equal(body.result.backupKeep, 10)
  await store.close()
})

test('dispatch creates a task and returns changed ids plus a snapshot', async () => {
  const { route, store } = await fixture()
  const response = await post(route, {
    protocolVersion: 1,
    method: 'dispatch',
    params: { command: { kind: 'create', id: ID, title: 'From RPC' } },
  })
  assert.equal(response.status, 200)
  const body = await response.json() as { ok: boolean; result: { changed: string[]; snapshot: { tasks: { id: string }[] } } }
  assert.equal(body.ok, true)
  assert.deepEqual(body.result.changed, [ID])
  assert.equal(body.result.snapshot.tasks[0]?.id, ID)
  await store.close()
})

test('invalid commands are rejected without touching the store', async () => {
  const { route, store } = await fixture()
  const response = await post(route, {
    protocolVersion: 1,
    method: 'dispatch',
    params: { command: { kind: 'create', id: 'not-a-uuid', title: '' } },
  })
  assert.equal(response.status, 200)
  const body = await response.json() as { ok: boolean; error: { code: string } }
  assert.equal(body.ok, false)
  assert.equal(body.error.code, 'taskwall/invalid-input')
  assert.equal(store.getSnapshot().snapshot.tasks.length, 0)
  await store.close()
})

test('an unsupported protocol version is rejected', async () => {
  const { route, store } = await fixture()
  const response = await post(route, { protocolVersion: 99, method: 'snapshot', params: {} })
  assert.equal(response.status, 400)
  await store.close()
})

test('non-JSON content is refused before dispatch', async () => {
  const { route, store } = await fixture()
  const response = await post(route, { protocolVersion: 1, method: 'snapshot', params: {} }, 'text/plain')
  assert.equal(response.status, 415)
  await store.close()
})

function importStore(tasks: unknown[]): string {
  return JSON.stringify({ app: 'dsh-taskwall', schemaVersion: 1, revision: 1, updatedAt: '2026-12-03T00:00:00.000Z', tasks })
}

const IMPORTED_ID = 'c3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d'

test('inspectImport previews counts without writing', async () => {
  const { route, store } = await fixture()
  await post(route, { protocolVersion: 1, method: 'dispatch', params: { command: { kind: 'create', id: ID, title: 'Local' } } })
  const response = await post(route, {
    protocolVersion: 1,
    method: 'inspectImport',
    params: {
      mode: 'merge',
      json: importStore([{
        id: IMPORTED_ID, title: 'Imported', notes: '', phase: 'board', done: false, order: 1,
        createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', revision: 1,
      }]),
    },
  })
  const body = await response.json() as { ok: boolean; result: { added: number; total: number } }
  assert.equal(body.ok, true)
  assert.equal(body.result.added, 1)
  assert.equal(body.result.total, 2)
  assert.equal(store.getSnapshot().snapshot.tasks.length, 1)
  await store.close()
})

test('import merges tasks and returns counts plus the new snapshot', async () => {
  const { route, store } = await fixture()
  await post(route, { protocolVersion: 1, method: 'dispatch', params: { command: { kind: 'create', id: ID, title: 'Local' } } })
  const response = await post(route, {
    protocolVersion: 1,
    method: 'import',
    params: {
      mode: 'merge',
      json: importStore([{
        id: IMPORTED_ID, title: 'Imported', notes: '', phase: 'board', done: false, order: 1,
        createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', revision: 1,
      }]),
    },
  })
  assert.equal(response.status, 200)
  const body = await response.json() as { ok: boolean; result: { added: number; snapshot: { tasks: { title: string }[] } } }
  assert.equal(body.ok, true)
  assert.equal(body.result.added, 1)
  assert.deepEqual(body.result.snapshot.tasks.map(task => task.title).sort(), ['Imported', 'Local'])
  await store.close()
})

test('import replace uses only the imported tasks', async () => {
  const { route, store } = await fixture()
  await post(route, { protocolVersion: 1, method: 'dispatch', params: { command: { kind: 'create', id: ID, title: 'Local' } } })
  const response = await post(route, {
    protocolVersion: 1,
    method: 'import',
    params: {
      mode: 'replace',
      json: importStore([{
        id: IMPORTED_ID, title: 'Replacement', notes: '', phase: 'board', done: false, order: 0,
        createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', revision: 1,
      }]),
    },
  })
  const body = await response.json() as { ok: boolean; result: { snapshot: { tasks: { title: string }[] } } }
  assert.equal(body.ok, true)
  assert.deepEqual(body.result.snapshot.tasks.map(task => task.title), ['Replacement'])
  await store.close()
})

test('import rejects malformed JSON and foreign files', async () => {
  const { route, store } = await fixture()
  const malformed = await post(route, { protocolVersion: 1, method: 'import', params: { mode: 'merge', json: '{' } })
  assert.equal(malformed.status, 200)
  const malformedBody = await malformed.json() as { ok: boolean; error: { code: string } }
  assert.equal(malformedBody.ok, false)
  assert.equal(malformedBody.error.code, 'taskwall/invalid-input')

  const foreign = await post(route, {
    protocolVersion: 1,
    method: 'import',
    params: { mode: 'merge', json: JSON.stringify({ schemaVersion: 1, tasks: [] }) },
  })
  const foreignBody = await foreign.json() as { ok: boolean; error: { code: string } }
  assert.equal(foreignBody.ok, false)
  await store.close()
})
