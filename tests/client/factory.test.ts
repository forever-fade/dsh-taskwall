import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')

interface FakeContext {
  effects: number
  registrations: { name: string; id?: string; key?: string; order?: number }[]
  localeNames: string[]
}

async function loadFactory(): Promise<{ apply: (ctx: unknown) => void; inject: string[] }> {
  const code = await readFile(join(root, 'client.js'), 'utf8')
  let registration: { factory: (require: (id: string) => unknown) => { apply: (ctx: unknown) => void; inject: string[] } } | undefined
  const win = {
    __ModuleLoader__: {
      load(value: typeof registration): void { registration = value },
    },
  }
  const document = {
    createElement: () => ({ setAttribute(): void {}, remove(): void {}, textContent: '' }),
    head: { append: () => undefined },
  }
  vm.runInNewContext(code, { window: win, document, console, crypto: globalThis.crypto, fetch: globalThis.fetch, setTimeout, clearTimeout, URL })
  assert.ok(registration)
  const exports = registration.factory((id: string) => {
    if (id === 'react') {
      return {
        createElement: () => null,
        Component: class Component { props: unknown; state: unknown },
      }
    }
    throw new Error(`unexpected require(${id})`)
  })
  return exports
}

test('client factory exposes apply and inject, and registers the sidebar entry plus main panel', async () => {
  const factory = await loadFactory()
  assert.equal(typeof factory.apply, 'function')
  assert.deepEqual([...factory.inject], ['slots', 'locale'])

  const context: FakeContext = { effects: 0, registrations: [], localeNames: [] }
  const ctx = {
    effect: (setup: () => void) => { context.effects += 1; setup() },
    locale: {
      register: (name: string) => { context.localeNames.push(name); return () => undefined },
      bind: () => (key: string) => key,
    },
    slots: {
      inject: (_slot: string, callback: () => void) => { callback() },
      register: (registration: { name: string; id?: string; key?: string; order?: number }) => {
        context.registrations.push(registration)
        return () => undefined
      },
    },
  }
  factory.apply(ctx)
  assert.ok(context.localeNames.includes('taskwall'))
  assert.ok(context.effects >= 2)
  assert.equal(context.registrations.length, 2)
  assert.deepEqual(context.registrations.map(entry => entry.name), ['sidebar.panellist', 'main'])
  assert.equal(context.registrations[0]?.id, 'taskwall')
  assert.equal(context.registrations[0]?.order, 20)
  assert.equal(context.registrations[1]?.key, 'taskwall')
})
