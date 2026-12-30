import assert from 'node:assert/strict'
import test from 'node:test'
import { memoryDatabase } from './memory.js'
import { createStudyService } from '../services/studyService.js'
import { currentAttemptId, solutionId } from '../../shared/attempt.js'

const day = '2026-12-30'
const oldDay = '2026-12-29'
const base = {
  id: 'dsa-original', kind: 'dsa', day: oldDay, title: 'Two Sum', track: 'DSA in Java',
  detail: 'x'.repeat(4000), minutes: 0, status: 'Attempted', revision: 0,
}
const attempt = { mode: 'new', minutes: 32, confidence: 2, complexity: 'O(n²)', mistake: 'Skipped duplicates' }

async function setup(t) {
  const db = memoryDatabase()
  t.after(() => db.close())
  const api = createStudyService(db, () => Date.parse(day + 'T12:00Z'))
  await api.load()
  return api
}

test('retry snapshots preserve full solutions, same-day order and corrections across a rename', async t => {
  const api = await setup(t)
  const [first] = await api.save({ result: base, attempt })
  const [edited] = await api.save({ result: { ...first, title: 'Two sum' }, attempt: { ...attempt, mode: 'edit', minutes: 30 } })
  const [second] = await api.save({ result: { ...edited, detail: 'Map', day }, attempt })
  await api.save({ result: { ...second, status: 'Solved', detail: 'Improved' }, attempt: { ...attempt, minutes: 12 } })
  const { entries } = await api.load()
  const history = entries.filter(x => x.id.startsWith('attempt-')).sort((a,b) => a.id.localeCompare(b.id))
  assert.deepEqual(history.map(x => JSON.parse(x.detail).minutes), [30, 32])
  assert.deepEqual(history.map(x => entries.find(s => s.id === solutionId(x.id)).detail), [base.detail, 'Map'])
  assert.equal(JSON.parse(entries.find(x => x.id === currentAttemptId(first.id)).detail).minutes, 12)
  assert.equal(entries.filter(x => x.kind === 'dsa').length, 1)
  assert.ok(entries.every(x => x.minutes === 0))
})

test('quick corrections retain metrics, a new day archives them and stale retries roll back the queue', async t => {
  const api = await setup(t)
  const [first] = await api.save({ result: base, attempt })
  const problems = [base.title]
  const session = { day, problems, result: { ...first, day } }
  const [, second] = await api.saveSession(session)
  const [edited] = await api.saveSession({ ...session, result: { ...second, status: 'Solved' } })
  await api.saveSession({ ...session, result: edited, attempt: { ...attempt, mode: 'edit' } })
  const before = await api.load()
  assert.equal(before.entries.filter(x => x.id.startsWith('attempt-')).length, 1)
  await assert.rejects(api.saveSession({ ...session, problems: [...problems, 'Other'], attempt }), { status: 409 })
  assert.deepEqual(await api.load(), before)
})

test('a legacy result contributes one known attempt, edits cannot predate an archived result', async t => {
  const api = await setup(t)
  const legacy = await api.save(await api.save(base))
  const [latest] = await api.save({ result: { ...legacy, day }, attempt })
  const { entries } = await api.load()
  const past = entries.filter(x => x.id.startsWith('attempt-'))
  assert.equal(past.length, 1)
  assert.equal(JSON.parse(past[0].detail).confidence, null)
  const earlier = { ...latest, day: '2026-12-28' }
  await assert.rejects(api.save({ result: earlier, attempt }), { status: 400 })
  await assert.rejects(api.save(earlier), { status: 400 })
  assert.deepEqual((await api.load()).entries, entries)
})

test('attempts require validated metrics and cannot be forged or saved apart from a DSA result', async t => {
  const api = await setup(t)
  for (const invalid of [{ mode: 'extra' }, { confidence: 0 }, { confidence: 6 }, { minutes: 0 },
    { minutes: 1.5 }, { minutes: 721 }, { complexity: 'fast' }, { mistake: 'x'.repeat(501) }, { extra: true }]) {
    await assert.rejects(api.save({ result: base, attempt: { ...attempt, ...invalid } }), { status: 400 })
  }
  for (const kind of ['attempt', 'solution']) {
    await assert.rejects(api.save({ ...base, kind, id: kind + '-fake' }), { status: 400 })
  }
  await assert.rejects(api.saveSession({ day, problems: [base.title], attempt }), { status: 400 })
  await assert.rejects(api.save({ result: { ...base, kind: 'note', id: 'note-' + oldDay, status: 'saved' }, attempt }), { status: 400 })
  assert.deepEqual((await api.load()).entries, [])
})
