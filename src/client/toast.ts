/** App-level toast controller: survives panel switches because its host lives in `shell.overlay`. */

export interface ToastSnapshot {
  /** Monotonic id so repeated messages restart the timer. */
  seq: number
  messageKey: string
  hasUndo: boolean
}

export interface ToastSource {
  getSnapshot(): ToastSnapshot | null
  subscribe(listener: () => void): () => void
}

export interface ToastController {
  readonly hooks: { toast: ToastSource }
  /** Show one message; an undo action replaces any pending toast. */
  show(messageKey: string, undo?: () => void | Promise<void>): void
  dismiss(): void
  /** Run the pending undo action and dismiss; failures are reported by the caller's undo. */
  runUndo(): Promise<void>
}

interface ToastRecord extends ToastSnapshot {
  undo?: () => void | Promise<void>
}

/**
 * Create the toast controller. The observable source keeps a stable identity so the
 * renderer can bind it with `hooks.toast` once per panel mount.
 */
export function createToastController(): ToastController {
  let state: ToastRecord | null = null
  let publicSnapshot: ToastSnapshot | null = null
  let seq = 0
  const listeners = new Set<() => void>()
  const publish = (): void => {
    publicSnapshot = state === null
      ? null
      : { seq: state.seq, messageKey: state.messageKey, hasUndo: state.hasUndo }
  }
  const notify = (): void => {
    publish()
    for (const listener of listeners) listener()
  }

  const source: ToastSource = {
    getSnapshot: () => publicSnapshot,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }

  const dismiss = (): void => {
    if (state === null) return
    state = null
    notify()
  }

  return {
    hooks: { toast: source },
    show(messageKey, undo) {
      seq += 1
      state = undo === undefined
        ? { seq, messageKey, hasUndo: false }
        : { seq, messageKey, hasUndo: true, undo }
      notify()
    },
    dismiss,
    async runUndo() {
      const pending = state
      if (pending?.undo === undefined) {
        dismiss()
        return
      }
      try {
        await pending.undo()
      } finally {
        // If the undo handler reported a new outcome, keep that toast instead of clearing it.
        if (state === pending) dismiss()
      }
    },
  }
}
