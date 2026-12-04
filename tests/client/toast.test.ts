import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createToastController } from '../../src/client/toast.ts'

test('showing and dismissing a toast notifies subscribers', () => {
  const controller = createToastController()
  let notifications = 0
  const unsubscribe = controller.hooks.toast.subscribe(() => { notifications += 1 })
  assert.equal(controller.hooks.toast.getSnapshot(), null)

  controller.show('toast.saved')
  const snapshot = controller.hooks.toast.getSnapshot()
  assert.ok(snapshot)
  assert.equal(snapshot.messageKey, 'toast.saved')
  assert.equal(snapshot.hasUndo, false)
  assert.equal(notifications, 1)

  controller.dismiss()
  assert.equal(controller.hooks.toast.getSnapshot(), null)
  assert.equal(notifications, 2)
  unsubscribe()
})

test('runUndo executes the pending action and dismisses', async () => {
  const controller = createToastController()
  let undone = false
  controller.show('toast.completed', async () => { undone = true })
  const snapshot = controller.hooks.toast.getSnapshot()
  assert.equal(snapshot?.hasUndo, true)
  await controller.runUndo()
  assert.equal(undone, true)
  assert.equal(controller.hooks.toast.getSnapshot(), null)
})

test('a later toast replaces the previous undo action', async () => {
  const controller = createToastController()
  let first = false
  let second = false
  controller.show('toast.completed', async () => { first = true })
  controller.show('toast.archived', async () => { second = true })
  assert.equal(controller.hooks.toast.getSnapshot()?.messageKey, 'toast.archived')
  await controller.runUndo()
  assert.equal(first, false)
  assert.equal(second, true)
})
