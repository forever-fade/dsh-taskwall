/** TaskWall Web plugin entry: registers the sidebar entry and the global `main` panel. */

import { CSS } from './styles.ts'
import { en, NS, zh } from './locales.ts'
import { TaskwallStore } from './store.ts'
import { RpcTransport } from './transport.ts'
import { TaskwallPanel } from './page.tsx'
import { TaskWallIcon } from './icons.tsx'
import { createToastController } from './toast.ts'
import type { ClientContext } from './dsh.ts'

const PANEL_ID = 'taskwall'
const PLUGIN_ID = 'dsh-taskwall'

/** Services required before the page can mount. */
export const inject = ['slots', 'locale']

/**
 * Register TaskWall into the DSH Web Client.
 * @param ctx - Client plugin context (slots, locale).
 */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en } as unknown as Record<string, Record<string, string>>))
  ctx.effect(() => {
    const style = document.createElement('style')
    style.setAttribute('data-plugin', PLUGIN_ID)
    style.setAttribute('data-plugin-css', `${PLUGIN_ID}/styles`)
    style.textContent = CSS
    document.head.append(style)
    return () => { style.remove() }
  })

  const t = ctx.locale.bind(NS)
  const store = new TaskwallStore(new RpcTransport())
  const toast = createToastController()

  // Sidebar entry: same id as the main panel below.
  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist',
    id: PANEL_ID,
    order: 20,
    locale: NS,
    label: () => t('panel.label'),
  }, TaskWallIcon))

  // Global page, selected by the sidebar entry through `ctx.layout.selectPanel('taskwall')`.
  ctx.slots.inject('main', () => ctx.slots.register({
    name: 'main',
    key: PANEL_ID,
    locale: NS,
    inject: () => ({ store, toast }),
  }, TaskwallPanel))
}
