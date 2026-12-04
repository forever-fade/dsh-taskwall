import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'

const dirs: string[] = []
const ID = 'b3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d'

after(async () => {
  await Promise.all(dirs.map(dir => rm(dir, { recursive: true, force: true })))
})

interface Route {
  path: string
  methods: readonly string[]
  requestBody: string
  fetch: (request: Request) => Promise<Response>
}

test('the built Host entry registers /api/taskwall/rpc and serves snapshot + dispatch', async () => {
  const home = await mkdtemp(join(tmpdir(), 'taskwall-home-'))
  dirs.push(home)
  process.env.DSH_HOME = home

  // @ts-expect-error -- the built artifact has no declaration file.
  const module = await import('../../index.js')
  assert.equal(typeof module.apply, 'function')
  assert.deepEqual([...module.inject], ['connection'])

  let route: Route | undefined
  let closed = false
  const ctx = {
    effect: (setup: () => void | (() => void)) => {
      setup()
    },
    connection: {
      fetch: {
        register: (value: Route) => {
          route = value
          return async () => { closed = true }
        },
      },
    },
  }
  module.apply(ctx, { dataDir: join(home, 'taskwall') })
  assert.ok(route)
  assert.equal(route.path, '/api/taskwall/rpc')
  assert.deepEqual([...route.methods], ['POST'])
  assert.equal(route.requestBody, 'buffered')

  const request = (body: unknown): Request => new Request('http://127.0.0.1/api/taskwall/rpc', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

  const snapshot = await route.fetch(request({ protocolVersion: 1, method: 'snapshot', params: {} }))
  assert.equal(snapshot.status, 200)
  const snapshotBody = await snapshot.json() as { ok: boolean; result: { snapshot: { tasks: unknown[] } } }
  assert.equal(snapshotBody.ok, true)
  assert.equal(snapshotBody.result.snapshot.tasks.length, 0)

  const created = await route.fetch(request({
    protocolVersion: 1,
    method: 'dispatch',
    params: { command: { kind: 'create', id: ID, title: 'Built entry task' } },
  }))
  const createdBody = await created.json() as { ok: boolean; result: { snapshot: { tasks: { title: string }[] } } }
  assert.equal(createdBody.ok, true)
  assert.equal(createdBody.result.snapshot.tasks[0]?.title, 'Built entry task')

  const file = JSON.parse(await readFile(join(home, 'taskwall', 'tasks.json'), 'utf8')) as { tasks: { title: string }[] }
  assert.equal(file.tasks[0]?.title, 'Built entry task')
  assert.equal(closed, false, 'register() returns the platform-owned disposer; the plugin does not close it synchronously')
})
