/** Minimal structural types for the Host Cordis context used by the TaskWall plugin. */

export interface ExactFetchRoute {
  path: string
  methods: readonly ('GET' | 'HEAD' | 'POST')[]
  requestBody: 'buffered' | 'streaming'
  fetch: (request: Request) => Promise<Response>
}

export interface HostContext {
  /** Register a disposer owned by the plugin fiber. */
  effect: (setup: () => void | (() => void | Promise<void>)) => void
  connection: {
    fetch: {
      register: (route: ExactFetchRoute) => () => Promise<void>
    }
  }
}
