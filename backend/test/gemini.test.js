import test from 'node:test'
import assert from 'node:assert/strict'
import { chmod, mkdtemp, rm, stat, symlink } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { storeKey } from '../config/key-file.js'
import { createGemini, decode } from '../providers/gemini.js'
import { createTutorService } from '../services/tutorService.js'
import { memoryDatabase } from './memory.js'
import { HttpError } from '../utils/httpError.js'

const input = { shareWithGemini: true, question: '  What does DECLARE do? ', example: 'DECLARE' }
const midnight = Date.parse('2026-12-30T00:00:00+05:30')
function setup(t) {
  const db = memoryDatabase()
  t.after(() => db.close())
  const calls = []
  const model = {
    configured: () => true,
    async answer(prompt) {
      calls.push(prompt)
      if (prompt.question === 'fail') throw new HttpError(429, 'quota')
      return 'Answer ' + calls.length
    },
  }
  return { db, model, calls, tutor: createTutorService(db, model, () => midnight) }
}

test('no model call without explicit consent, a supported exercise and valid inputs', async t => {
  const { tutor, calls, model } = setup(t)
  for (const invalid of [{ shareWithGemini: false }, { shareWithGemini: 'true' }, { question: '' },
    { question: 'a'.repeat(1601) }, { example: 7 }, { example: 'a'.repeat(2001) }, { history: [] }]) {
    await assert.rejects(tutor.ask('plsql', { ...input, ...invalid }), { status: 400 })
  }
  await assert.rejects(tutor.ask('other', input), { status: 400 })
  model.configured = () => false
  await assert.rejects(tutor.ask('plsql', input), { status: 503, reason: 'missing' })
  assert.equal(calls.length, 0)
})

test('tutor limits context to three turns and local history to 16 from the same exercise', async t => {
  const { db, model, calls } = setup(t)
  let time = midnight
  const tutor = createTutorService(db, model, () => time)
  for (let i = 1; i <= 18; i++) {
    await tutor.ask('plsql', { ...input, question: 'Q' + i })
    time += 60000
  }
  assert.deepEqual(calls.at(-1).previous.map(turn => turn.question), ['Q15', 'Q16', 'Q17'])
  const reopened = createTutorService(db, model, () => time)
  const { history } = await reopened.session('plsql')
  assert.equal(history.length, 16)
  assert.equal(history[0].question, 'Q3')
  assert.deepEqual((await reopened.session('arrays')).history, [])
  await reopened.ask('arrays', input)
  assert.deepEqual(calls.at(-1).previous, [])
})

test('failed answers never enter history and still count against the shared minute budget', async t => {
  const { tutor, calls } = setup(t)
  await assert.rejects(tutor.ask('arrays', { ...input, question: 'fail' }), { reason: 'quota' })
  assert.deepEqual((await tutor.session('arrays')).history, [])
  for (let i = 0; i < 4; i++) await tutor.ask('plsql', input)
  await assert.rejects(tutor.ask('arrays', input), { status: 429, reason: 'minute' })
  assert.equal(calls.length, 5)
  assert.equal(calls[1].question, input.question.trim())
})

test('daily answer limit persists across restarts and resets at midnight in India', async t => {
  const { db, model, tutor } = setup(t)
  for (let n = 0; n < 30; n++) {
    await db.run("INSERT INTO tutor_turn (exercise,question,reply,created_at) VALUES ('arrays','q','a',?)", [midnight])
  }
  await assert.rejects(tutor.ask('plsql', input), { status: 429, reason: 'day' })
  const tomorrow = createTutorService(db, model, () => midnight + 86400000)
  assert.equal((await tomorrow.ask('plsql', input)).reply, 'Answer 1')
})

test('a second simultaneous request is rejected without being forwarded', async t => {
  const { tutor, model } = setup(t)
  const start = Promise.withResolvers()
  const finish = Promise.withResolvers()
  model.answer = () => { start.resolve(); return finish.promise }
  const first = tutor.ask('arrays', input)
  await start.promise
  await assert.rejects(tutor.ask('plsql', input), { status: 503, reason: 'busy' })
  finish.resolve('done')
  await first
})

async function temporaryLocal(t) {
  const local = await mkdtemp(fileURLToPath(new URL('../../.local/tmp/mock-key-', import.meta.url)))
  t.after(() => rm(local, { recursive: true, force: true }))
  return local
}

test('only synthetic keys can be used in this fixture, with owner-only permissions and deliberate rotation', async t => {
  const local = await temporaryLocal(t)
  const provider = createGemini(local, () => assert.fail('Unexpected network call'))
  assert.equal(await provider.configured(), false)
  await assert.rejects(storeKey(local, Buffer.from('invalid key')))
  await storeKey(local, Buffer.from('synthetic-test-value'))
  const file = join(local, 'secrets', 'gemini.key')
  assert.equal((await stat(file)).mode & 0o777, 0o600)
  assert.equal(await provider.configured(), true)
  await assert.rejects(storeKey(local, Buffer.from('second-synthetic-value')), { code: 'EEXIST' })
  await storeKey(local, Buffer.from('second-synthetic-value'), true)
  assert.equal((await stat(file)).size, 22)
  await chmod(file, 0o644)
  assert.equal(await provider.configured(), false)
  await assert.rejects(provider.answer({}), { reason: 'missing' })
})

test('linked secret directories fail closed', async t => {
  const local = await temporaryLocal(t)
  await symlink(local, join(local, 'secrets'))
  await assert.rejects(storeKey(local, Buffer.from('synthetic-test-value')))
  assert.equal(await createGemini(local, () => {}).configured(), false)
})

const completed = message => ({ status: 'completed', steps: [
  { type: 'thought', content: [{ type: 'text', text: 'hidden' }] },
  { type: 'model_output', content: [{ type: 'text', text: message }, { type: 'text', text: '!' }] },
] })

test('simulated Gemini request is stateless, rejects redirects and never returns a key', async t => {
  const local = await temporaryLocal(t)
  const dummy = 'synthetic-test-value'
  await storeKey(local, Buffer.from(dummy))
  const prompt = { exercise: 'plsql', example: 'code', previous: [], question: 'why?' }
  let request
  let reply = 'Answer'
  const provider = createGemini(local, async (url, options) => {
    request = { url, ...options }
    return Response.json(completed(reply))
  })
  assert.equal(await provider.answer(prompt), 'Answer!')
  assert.equal(request.redirect, 'error')
  assert.equal(request.url, 'https://generativelanguage.googleapis.com/v1beta/interactions')
  const body = JSON.parse(request.body)
  assert.equal(body.store, false)
  assert.deepEqual(JSON.parse(body.input), prompt)
  assert.equal(request.body.includes(dummy), false)
  reply = dummy
  await assert.rejects(provider.answer(prompt), { reason: 'invalid' })
  const timeout = createGemini(local, () => { throw new DOMException('private detail', 'TimeoutError') })
  await assert.rejects(timeout.answer(prompt), { status: 504, reason: 'timeout' })
})

test('provider errors contain no upstream details and malformed responses fail safely', () => {
  for (const [code, reason] of [[400, 'request'], [401, 'key'], [403, 'key'], [404, 'model'], [429, 'quota'], [500, 'network']]) {
    assert.throws(() => decode(code, 'private detail'), { reason, message: reason })
  }
  for (const body of [null, {}, 'malformed', completed('a'.repeat(12001))]) {
    assert.throws(() => decode(200, body), { reason: 'invalid' })
  }
})
