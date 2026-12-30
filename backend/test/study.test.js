import test from 'node:test'
import assert from 'node:assert/strict'
import { memoryDatabase } from './memory.js'
import { createStudyService } from '../services/studyService.js'
import { lockLearner } from '../models/studyModel.js'
import { database } from '../config/db.js'

const day = '2026-12-30'
const midnight = Date.parse(day + 'T00:00:00+05:30')
const base = {
  id: 'dsa-first', kind: 'dsa', day, title: 'Two Sum', track: 'DSA in Java',
  detail: 'Use map', minutes: 0, status: 'Attempted', revision: 0,
}
async function setup(t) {
  const db = memoryDatabase()
  t.after(() => db.close())
  const api = createStudyService(db, () => midnight)
  await api.load()
  return { db, ...api }
}

test('a concurrent first visit preserves the start date across an Indian midnight', async t => {
  const db = memoryDatabase()
  t.after(() => db.close())
  const api = createStudyService(db, () => midnight - 1)
  const visits = await Promise.all([api.load(), api.load()])
  assert.deepEqual(visits[0], visits[1])
  assert.deepEqual(await createStudyService(db, () => midnight).load(), { today: day, startedOn: '2026-12-29', entries: [] })
})

test('only one of two concurrent updates can advance a revision', async t => {
  const api = await setup(t)
  const first = await api.save({ ...base, title: '  Two Sum  ' })
  assert.equal(first.title, 'Two Sum')
  assert.equal(first.revision, 1)
  const saves = await Promise.allSettled([api.save(first), api.save(first)])
  assert.equal(saves.filter(r => r.status === 'fulfilled').length, 1)
  assert.equal(saves.find(r => r.status === 'rejected').reason.status, 409)
  assert.deepEqual((await api.load()).entries, [{ ...first, revision: 2 }])
  await assert.rejects(api.save(base), { status: 409 })
  await assert.rejects(api.save({ ...base, id: 'dsa-other', title: ' two SUM ' }), { status: 409 })
})

test('the ordered queue is separate from timed practice and results', async t => {
  const api = await setup(t)
  const problems = ['Two Sum', 'Stacks', 'Trees', 'Lists']
  const created = await api.saveSession({ day, problems: problems.slice(0, 2), result: base })
  assert.equal(created.length, 3)
  const result = { ...created[2], status: 'Solved' }
  const more = await api.saveSession({ day, problems })
  assert.equal(more.length, 2)
  assert.ok(more.every(row => row.kind === 'queue' && row.minutes === 0))
  assert.deepEqual(await api.saveSession({ day, problems, result }), [{ ...result, revision: 2 }])
  const entries = (await api.load()).entries
  assert.deepEqual(entries.filter(row => row.kind === 'queue').map(row => row.title), problems)
  assert.equal(entries.filter(row => row.kind === 'dsa').length, 1)
  for (const list of [problems, problems.slice(0, 1), problems.toReversed()]) {
    await assert.rejects(api.saveSession({ day, problems: list }), { status: 409 })
  }
})

test('a stale result rolls back the entire appended list', async t => {
  const api = await setup(t)
  const result = await api.save(base)
  await api.saveSession({ day, problems: [base.title], result })
  const before = await api.load()
  await assert.rejects(api.saveSession({ day, problems: [base.title, 'Lists'], result }), { status: 409 })
  assert.deepEqual(await api.load(), before)
})

test('the first queue item remembers a retry before its result changes', async t => {
  const api = await setup(t)
  const old = await api.save({ ...base, day: '2026-12-29', status: 'Revisit' })
  const [row, updated] = await api.saveSession({ day, problems: [base.title], result: { ...old, day, status: 'Solved' } })
  assert.equal(row.detail, 'retry')
  assert.equal(updated.status, 'Solved')
  assert.equal(updated.detail, old.detail)
})

test('only today can be changed and results must belong to distinct valid questions', async t => {
  const api = await setup(t)
  for (const problems of [[], [''], [42], ['Two Sum', ' two sum '], ['Other'], ['a'.repeat(161)]]) {
    await assert.rejects(api.saveSession({ day, problems, result: base }), { status: 400 })
  }
  await assert.rejects(api.saveSession({ day: '2026-12-29', problems: ['X'] }), { status: 409 })
  await assert.rejects(api.saveSession({ day, problems: ['X'], extra: 0 }), { status: 400 })
  assert.deepEqual((await api.load()).entries, [])
})

test('archived tracks and kinds remain stored and cannot receive new progress', async t => {
  const api = await setup(t)
  for (const [kind, track] of [['focus', 'PostgreSQL'], ['project', 'PL/SQL'], ['interview', 'PL/SQL']]) {
    await api.db.run('INSERT INTO study_entry VALUES (?,?,?,?,?,?,?,?,?)',
      [kind + '-old', kind, day, 'Old', track, '', 0, 'done', 1])
    await assert.rejects(api.save({ ...base, kind, track, id: kind + '-new' }), { status: 400 })
  }
  assert.equal((await api.db.all('SELECT id FROM study_entry')).length, 3)
  assert.deepEqual((await api.load()).entries, [])
})

test('plan settings require a complete schedule and two time windows including a break', async t => {
  const api = await setup(t)
  const config = { workdays: [1, 2], workStart: 1200, workMinutes: 180, offStart: 600, offMinutes: 300, priority: 'PL/SQL' }
  const settings = { ...base, id: 'settings-planner', kind: 'settings', status: 'saved', detail: JSON.stringify(config) }
  for (const invalid of [{ workdays: [2, 2] }, { workdays: [7] }, { workStart: 1400 }, { offMinutes: 600 },
    { workMinutes: 66 }, { priority: 'DevOps' }, { extra: 1 }, { workMinutes: '90' }]) {
    await assert.rejects(api.save({ ...settings, detail: JSON.stringify({ ...config, ...invalid }) }), { status: 400 })
  }
  await assert.rejects(api.save({ ...settings, detail: '{' }), { status: 400 })
  const saved = await api.save(settings)
  assert.deepEqual((await api.load()).entries, [saved])
})

test('both daily blocks and Oracle syntax persist while invalid progress is rejected', async t => {
  const api = await setup(t)
  const task = { ...base, id: 'task-' + day + '-work-0', kind: 'task', minutes: 30, status: 'done' }
  await api.save(task)
  await api.save({ ...task, id: 'task-' + day + '-work-2', track: 'PL/SQL' })
  const syntax = { ...base, id: 'syntax-0', kind: 'syntax', status: 'done' }
  await api.save({ ...syntax, track: 'PL/SQL' })
  assert.equal((await api.load()).entries.length, 3)
  for (const invalid of [syntax, { day: '2026-12-31' }, { day: '2026-02-29' }, { track: 'DevOps & SRE' },
    { id: 'dsa-?' }, { id: 'queue-x', kind: 'queue', status: 'saved' }, { minutes: 1 }, { extra: 1 },
    { revision: -1 }, { revision: 0.5 }, { title: null }, { status: 'unknown' }, { detail: 'x'.repeat(4001) },
    { id: 'focus-1', kind: 'focus', status: 'done' }, { ...task, minutes: 721 }]) {
    await assert.rejects(api.save({ ...base, ...invalid }), { status: 400 })
  }
})

test('the A2Z source is versioned, restricted to DSA and independent of the personal schedule', async t => {
  const api = await setup(t)
  const setting = { ...base, kind: 'settings', id: 'settings-dsa-source', detail: 'a2z', status: 'saved' }
  await assert.rejects(api.save({ ...setting, detail: 'invalid' }), { status: 400 })
  await assert.rejects(api.save({ ...setting, track: 'PL/SQL' }), { status: 400 })
  const saved = await api.save(setting)
  assert.deepEqual((await api.load()).entries, [saved])
  await assert.rejects(api.save(setting), { status: 409 })
  assert.equal((await api.save({ ...saved, detail: 'plan' })).revision, 2)
})

test('aliases share results and retry priority without renaming an existing list', async t => {
  const api = await setup(t)
  const first = await api.save({ ...base, title: 'Merge Sorting' })
  await assert.rejects(api.save({ ...base, id: 'dsa-new', title: 'MERGE SORT' }), { status: 409 })
  await assert.rejects(api.saveSession({ day, problems: ['Merge Sort', first.title] }), { status: 400 })
  const [queued, result] = await api.saveSession({
    day, problems: ['Merge Sort'], result: { ...first, status: 'Solved' },
  })
  assert.equal(queued.detail, 'retry')
  assert.equal(queued.title, 'Merge Sort')
  assert.equal(result.id, first.id)
  assert.equal(result.revision, 2)
})

test('MySQL pins transactions to one connection, locks the learner and releases after commit or rollback', async () => {
  const calls = []
  const connection = {
    beginTransaction: () => calls.push('begin'), commit: () => calls.push('commit'),
    rollback: () => calls.push('rollback'), release: () => calls.push('release'),
    execute(sql, args) {
      if (sql.includes('FOR UPDATE')) { calls.push('lock'); return [[{ id: 1 }]] }
      assert.deepEqual(args, ['value'])
      if (sql === 'duplicate') throw Object.assign(new Error(), { code: 'ER_DUP_ENTRY' })
      return [{ affectedRows: 1 }]
    },
  }
  const db = database({ getConnection: () => connection })
  assert.equal(await db.transaction(async tx => {
    await lockLearner(tx)
    return tx.run('insert', ['value'])
  }), 1)
  await assert.rejects(db.transaction(tx => tx.run('duplicate', ['value'])), { status: 409 })
  assert.deepEqual(calls, ['begin', 'lock', 'commit', 'release', 'begin', 'rollback', 'release'])
})
