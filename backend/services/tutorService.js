import * as tutorModel from '../models/tutorModel.js'
import { HttpError } from '../utils/httpError.js'
import { studyDay } from '../utils/studyDay.js'
import { validateExercise, validateQuestion } from '../validators/tutorValidator.js'

export function createTutorService(db, provider, now = Date.now) {
  let active = false
  let attempts = []

  async function session(exercise) {
    validateExercise(exercise)
    const configured = await provider.configured()
    const history = await tutorModel.recentTurns(db, exercise, 16)
    return { configured, history }
  }

  async function reserve() {
    const time = now()
    attempts = attempts.filter(at => at > time - 60000)
    if (attempts.length >= 5) throw new HttpError(429, 'minute')
    const midnight = Date.parse(studyDay(time) + 'T00:00:00+05:30')
    const todayCount = await tutorModel.countTurnsSince(db, midnight)
    if (todayCount >= 30) throw new HttpError(429, 'day')
    attempts.push(time)
  }

  async function ask(exercise, input) {
    const { question, example } = validateQuestion(exercise, input)
    if (!await provider.configured()) throw new HttpError(503, 'missing')
    if (active) throw new HttpError(503, 'busy')
    active = true
    try {
      await reserve()
      const previous = await tutorModel.recentTurns(db, exercise, 3)
      const reply = await provider.answer({ exercise, example, previous, question })
      await tutorModel.saveTurn(db, exercise, question, reply, now())
      return { question, reply }
    } finally {
      active = false
    }
  }

  return { session, ask }
}
