import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_PREFS, normalizePrefs } from '../../src/client/prefs.ts'

test('unknown preference payloads fall back to defaults', () => {
  assert.deepEqual(normalizePrefs(null), DEFAULT_PREFS)
  assert.deepEqual(normalizePrefs({ views: { board: 'calendar' }, sort: 'random' }), DEFAULT_PREFS)
})

test('valid preferences are preserved per region', () => {
  const prefs = normalizePrefs({
    views: { board: 'gantt', archive: 'wall', trash: 'gantt' },
    sort: 'due',
    ganttScale: 'week',
  })
  assert.deepEqual(prefs.views, { board: 'gantt', archive: 'wall', trash: 'gantt' })
  assert.equal(prefs.sort, 'due')
  assert.equal(prefs.ganttScale, 'week')
})

test('an unknown gantt scale falls back to day', () => {
  const prefs = normalizePrefs({ ganttScale: 'quarter' })
  assert.equal(prefs.ganttScale, 'day')
})
