/** Page-level toast view bound to the app-level controller. */

import * as React from 'react'
import type { Translate } from '../dsh.ts'
import type { ToastController } from '../toast.ts'

export interface ToastViewProps {
  controller: ToastController
  t: Translate
}

const SHOW_MS = 5000

/** One transient action result. Hovering or focusing keeps it open; Ctrl/⌘+Z runs undo. */
export function ToastView({ controller, t }: ToastViewProps): React.ReactElement | null {
  const toast = React.useSyncExternalStore(
    controller.hooks.toast.subscribe,
    controller.hooks.toast.getSnapshot,
    controller.hooks.toast.getSnapshot,
  )
  const [paused, setPaused] = React.useState(false)

  React.useEffect(() => { setPaused(false) }, [toast?.seq])

  React.useEffect(() => {
    if (toast === null || paused) return
    const timer = setTimeout(controller.dismiss, SHOW_MS)
    return () => { clearTimeout(timer) }
  }, [controller, paused, toast])

  React.useEffect(() => {
    if (toast === null || !toast.hasUndo) return
    const onKeyDown = (event: KeyboardEvent): void => {
      const target = event.target
      const inField = target instanceof HTMLElement
        && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      if (inField) return
      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        void controller.runUndo()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('keydown', onKeyDown) }
  }, [controller, toast])

  if (toast === null) return null

  return React.createElement('div', {
    className: 'tw-toast',
    role: 'status',
    onMouseEnter: () => { setPaused(true) },
    onMouseLeave: () => { setPaused(false) },
    onFocusCapture: () => { setPaused(true) },
    onBlurCapture: () => { setPaused(false) },
  },
  React.createElement('span', null, t(toast.messageKey)),
  toast.hasUndo
    ? React.createElement('button', { type: 'button', onClick: () => { void controller.runUndo() } }, t('action.undo'))
    : null,
  React.createElement('button', { type: 'button', onClick: controller.dismiss, 'aria-label': t('action.close') }, '×'))
}
