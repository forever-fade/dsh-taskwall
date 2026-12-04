/** Minimal structural types for the DSH Web Client context used by TaskWall. */

export interface ClientSlotRegistration {
  name: string
  id?: string
  key?: string
  order?: number
  locale?: string
  label?: () => string
  inject?: () => Record<string, unknown>
}

export interface ClientContext {
  effect: (setup: () => void | (() => void)) => void
  slots: {
    inject: (slot: string, callback: () => void) => void
    register: (registration: ClientSlotRegistration, component: unknown) => () => void
  }
  locale: {
    register: (namespace: string, dictionaries: Record<string, Record<string, string>>) => () => void
    bind: (namespace: string) => Translate
  }
}

export type Translate = (key: string, vars?: Record<string, string | number>) => string
