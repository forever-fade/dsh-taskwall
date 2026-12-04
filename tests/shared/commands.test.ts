import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseCommand, parseRpcRequest } from '../../src/shared/commands.ts'

const ID = 'b3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d'

test('accepts a valid create command', () => {
  const result = parseCommand({
    kind: 'create',
    id: ID,
    title: 'Write report',
    notes: 'Collect numbers',
    startAt: '2026-12-05',
    dueAt: '2026-12-12',
    color: 'blue',
  })
  assert.equal(result.ok, true)
  if (!result.ok) return
  assert.equal(result.value.kind, 'create')
})

test('rejects unknown fields, duplicated flags and bad values', () => {
  assert.equal(parseCommand({ kind: 'create', id: ID, title: 'x', extra: true }).ok, false)
  assert.equal(parseCommand({ kind: 'create', id: 'not-a-uuid', title: 'x' }).ok, false)
  assert.equal(parseCommand({ kind: 'create', id: ID, title: '' }).ok, false)
  assert.equal(parseCommand({ kind: 'create', id: ID, title: 'x', color: 'pink' }).ok, false)
  assert.equal(parseCommand({ kind: 'update', id: ID, baseRevision: -1, patch: { title: 'x' } }).ok, false)
  assert.equal(parseCommand({ kind: 'archive', id: ID, baseRevision: 1, reason: 'maybe' }).ok, false)
  assert.equal(parseCommand({ kind: 'reorder', ids: ['nope'], baseRevision: 1 }).ok, false)
})

test('rejects impossible calendar dates', () => {
  assert.equal(parseCommand({ kind: 'create', id: ID, title: 'x', startAt: '2026-02-31' }).ok, false)
  assert.equal(parseCommand({ kind: 'create', id: ID, title: 'x', dueAt: '2026-13-01' }).ok, false)
})

test('rejects an empty patch and inverted dates', () => {
  assert.equal(parseCommand({ kind: 'update', id: ID, baseRevision: 1, patch: {} }).ok, false)
  assert.equal(parseCommand({
    kind: 'update',
    id: ID,
    baseRevision: 1,
    patch: { startAt: '2026-12-10', dueAt: '2026-12-01' },
  }).ok, false)
})

test('parses protocol envelopes and rejects unknown versions or methods', () => {
  assert.equal(parseRpcRequest({ protocolVersion: 1, method: 'snapshot', params: {} }).ok, true)
  assert.equal(parseRpcRequest({ protocolVersion: 2, method: 'snapshot', params: {} }).ok, false)
  assert.equal(parseRpcRequest({ protocolVersion: 1, method: 'deleteEverything', params: {} }).ok, false)
  assert.equal(parseRpcRequest({ protocolVersion: 1, method: 'snapshot', params: { extra: 1 } }).ok, false)
  // The envelope accepts dispatch params; the command itself is validated by the router.
  assert.equal(parseRpcRequest({ protocolVersion: 1, method: 'dispatch', params: {} }).ok, true)
})
