/** HTTP adapter for `POST /api/taskwall/rpc`. Only owner Peers reach this exact route. */

import { parseCommand, parseRpcRequest } from '../shared/commands.ts'
import { MAX_REQUEST_BYTES } from '../shared/limits.ts'
import { parseStore } from '../shared/migrations.ts'
import type { ImportMode } from '../shared/import.ts'
import type { TaskStore } from './store.ts'

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

function payloadError(error: { code: string; message: string; details?: Record<string, unknown> }, status = 200): Response {
  return json({ ok: false, error }, status)
}

/** Build the request handler bound to one open store. */
export function createRpcRouter(store: TaskStore): (request: Request) => Promise<Response> {
  return async (request: Request): Promise<Response> => {
    if (request.method !== 'POST') return new Response('method not allowed', { status: 405 })
    const contentType = request.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase()
    if (contentType !== 'application/json') return new Response('content type must be application/json', { status: 415 })
    const declared = Number(request.headers.get('content-length') ?? '0')
    if (Number.isFinite(declared) && declared > MAX_REQUEST_BYTES) {
      return payloadError({ code: 'taskwall/too-large', message: 'The request body is too large.' }, 413)
    }
    let text: string
    try {
      text = await request.text()
    } catch {
      return payloadError({ code: 'taskwall/invalid-input', message: 'The request body could not be read.' }, 400)
    }
    if (text.length > MAX_REQUEST_BYTES) {
      return payloadError({ code: 'taskwall/too-large', message: 'The request body is too large.' }, 413)
    }
    if (Buffer.byteLength(text, 'utf8') > MAX_REQUEST_BYTES) {
      return payloadError({ code: 'taskwall/too-large', message: 'The request body is too large.' }, 413)
    }
    let raw: unknown
    try {
      raw = JSON.parse(text)
    } catch {
      return payloadError({ code: 'taskwall/invalid-input', message: 'The request body is not JSON.' }, 400)
    }
    const envelope = parseRpcRequest(raw)
    if (!envelope.ok) return payloadError(envelope.error, 400)
    const parsed = envelope.value

    try {
      if (parsed.method === 'snapshot') {
        return json({ ok: true, result: store.getSnapshot() })
      }
      if (parsed.method === 'export') {
        const { snapshot } = store.getSnapshot()
        const date = new Date().toISOString().slice(0, 10).replaceAll('-', '')
        return json({ ok: true, result: { filename: `taskwall-${date}.json`, json: `${JSON.stringify(snapshot, null, 2)}\n` } })
      }
      if (parsed.method === 'inspectImport') {
        const jsonText = parsed.params.json
        const mode = parsed.params.mode
        if (typeof jsonText !== 'string' || (mode !== 'merge' && mode !== 'replace')) {
          return payloadError({ code: 'taskwall/invalid-input', message: 'The import payload is not valid.' })
        }
        let raw: unknown
        try {
          raw = JSON.parse(jsonText)
        } catch {
          return payloadError({ code: 'taskwall/invalid-input', message: 'The import payload is not valid JSON.' })
        }
        const parsedStore = parseStore(raw, new Date().toISOString())
        if (!parsedStore.ok) return payloadError(parsedStore.error)
        return json({ ok: true, result: { ...store.previewImport(parsedStore.state.tasks, mode), warnings: parsedStore.warnings } })
      }
      if (parsed.method === 'backups') {
        return json({ ok: true, result: { backups: await store.listBackups() } })
      }
      if (parsed.method === 'restoreBackup') {
        const name = parsed.params.name
        if (typeof name !== 'string') {
          return payloadError({ code: 'taskwall/invalid-input', message: 'The backup name is not valid.' })
        }
        const outcome = await store.restoreBackup(name)
        if (!outcome.ok) return payloadError(outcome.error)
        return json({ ok: true, result: { ...outcome.result, warnings: [] } })
      }
      if (parsed.method === 'import') {
        const jsonText = parsed.params.json
        const mode = parsed.params.mode
        if (typeof jsonText !== 'string' || (mode !== 'merge' && mode !== 'replace')) {
          return payloadError({ code: 'taskwall/invalid-input', message: 'The import payload is not valid.' })
        }
        let raw: unknown
        try {
          raw = JSON.parse(jsonText)
        } catch {
          return payloadError({ code: 'taskwall/invalid-input', message: 'The import payload is not valid JSON.' })
        }
        const parsedStore = parseStore(raw, new Date().toISOString())
        if (!parsedStore.ok) return payloadError(parsedStore.error)
        const outcome = await store.importTasks(parsedStore.state.tasks, mode as ImportMode)
        if (!outcome.ok) return payloadError(outcome.error)
        return json({
          ok: true,
          result: { ...outcome.result, warnings: parsedStore.warnings },
        })
      }
      const command = parseCommand(parsed.params.command)
      if (!command.ok) return payloadError(command.error)
      const result = await store.dispatch(command.value)
      if (!result.ok) return payloadError(result.error)
      return json({ ok: true, result: { changed: result.changed, snapshot: result.state } })
    } catch {
      return payloadError({ code: 'taskwall/internal', message: 'The request failed.' }, 500)
    }
  }
}
