/** TaskWall Host plugin entry: opens the local store and exposes the `/api/taskwall/rpc` route. */

import { backupKeep, resolveDataDir } from './paths.ts'
import { createRpcRouter } from './rpc.ts'
import { TaskStore } from './store.ts'
import type { HostContext } from './dsh.ts'
import type { HostConfig } from './paths.ts'

/** The route requires the Host connection service; without it the plugin stays inactive. */
export const inject = ['connection']

function internalError(): Response {
  return new Response(JSON.stringify({ ok: false, error: { code: 'taskwall/internal', message: 'The task store is unavailable.' } }), {
    status: 500,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

/**
 * Register the TaskWall Host surface.
 * @param ctx - Host plugin context.
 * @param config - Optional data directory and backup retention overrides.
 */
export function apply(ctx: HostContext, config?: HostConfig): void {
  let storePromise: Promise<TaskStore>
  try {
    const target = resolveDataDir(config)
    storePromise = TaskStore.open({ dir: target.dir, backupKeep: backupKeep(config) })
  } catch (error) {
    console.error('[taskwall] data directory configuration is invalid:', error instanceof Error ? error.message : String(error))
    return
  }

  storePromise
    .then(store => {
      const { warnings } = store.getSnapshot()
      if (warnings.length > 0) console.warn(`[taskwall] store opened with ${String(warnings.length)} warning(s)`)
    })
    .catch(error => {
      console.error('[taskwall] task store could not be opened:', error instanceof Error ? error.message : String(error))
    })

  ctx.effect(() => () => {
    void storePromise.then(store => store.close()).catch(() => undefined)
  })

  ctx.connection.fetch.register({
    path: '/api/taskwall/rpc',
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: async (request: Request): Promise<Response> => {
      try {
        const store = await storePromise
        return await createRpcRouter(store)(request)
      } catch {
        return internalError()
      }
    },
  })
}
