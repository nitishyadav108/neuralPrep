import test from 'node:test'
import assert from 'node:assert/strict'
import { createStudyController } from '../controllers/studyController.js'
import { createTutorController } from '../controllers/tutorController.js'
import { errorHandler } from '../middleware/errorHandler.js'
import { createStudyService } from '../services/studyService.js'
import { createTutorService } from '../services/tutorService.js'
import { memoryDatabase } from './memory.js'

// Exercise controllers through to the SQL models without opening a port.
async function request(handler, req = {}) {
  const res = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this },
    json(body) { this.body = body },
  }
  try {
    await handler(req, res)
  } catch (error) {
    errorHandler(error, req, res, () => {})
  }
  return { status: res.statusCode, body: res.body }
}

test('the study controller returns stored rows and a stale edit returns a safe conflict', async t => {
  const db = memoryDatabase()
  t.after(() => db.close())
  const study = createStudyController(createStudyService(db))
  const { body: { today } } = await request(study.loadStudy)
  const result = {
    id: 'dsa-example', kind: 'dsa', title: 'Example', status: 'Attempted', day: today,
    track: 'DSA in Java', detail: 'Use a map', minutes: 0, revision: 0,
  }
  const { body: changes } = await request(study.saveDsaSession, {
    body: { day: today, problems: [result.title], result },
  })
  assert.equal(changes[0].kind, 'queue')
  assert.deepEqual(changes[1], { ...result, revision: 1 })
  const edit = { body: { ...changes[1], status: 'Solved' } }
  const saved = await request(study.saveEntry, edit)
  assert.deepEqual(saved, { status: 200, body: { ...edit.body, revision: 2 } })
  assert.deepEqual(await request(study.saveEntry, edit), { status: 409, body: {} })
  const { body: { entries } } = await request(study.loadStudy)
  assert.deepEqual(entries.find(row => row.kind === 'dsa'), saved.body)
})

test('the tutor controller requires consent and keeps history specific to the requested exercise', async t => {
  const db = memoryDatabase()
  t.after(() => db.close())
  const calls = []
  const provider = {
    configured: () => true,
    async answer(prompt) { calls.push(prompt); return 'Example answer' },
  }
  const tutor = createTutorController(createTutorService(db, provider))
  const params = { exercise: 'arrays' }
  const body = { question: '  Why?  ', example: 'int[] values' }
  assert.deepEqual(await request(tutor.askQuestion, { params, body }), { status: 400, body: {} })
  assert.equal(calls.length, 0)
  const response = await request(tutor.askQuestion, { params, body: { ...body, shareWithGemini: true } })
  assert.deepEqual(response, { status: 200, body: { question: 'Why?', reply: 'Example answer' } })
  assert.equal(calls[0].exercise, params.exercise)
  assert.deepEqual((await request(tutor.getSession, { params })).body.history, [response.body])
  assert.deepEqual((await request(tutor.getSession, { params: { exercise: 'plsql' } })).body.history, [])
})

test('unexpected errors never disclose internal details in a controller response', async () => {
  const study = createStudyController({ async load() { throw new Error('internal test detail') } })
  assert.deepEqual(await request(study.loadStudy), { status: 500, body: {} })
})
