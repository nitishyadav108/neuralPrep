import { problemKey } from '../../shared/dsa-key.js'
import * as studyModel from '../models/studyModel.js'
import { HttpError } from '../utils/httpError.js'
import { studyDay } from '../utils/studyDay.js'
import { validateDsaSession, validateEntry } from '../validators/studyValidator.js'
import { validateAttempt } from '../validators/attemptValidator.js'
import { check, fields } from '../validators/common.js'
import { updateAttempts } from './attemptService.js'

async function saveResult(tx, result, mode, metrics) {
  const key = problemKey(result.title)
  const others = await studyModel.otherResultTitles(tx, result.id)
  if (others.some(title => problemKey(title) === key)) throw new HttpError(409)
  const changes = await updateAttempts(tx, result, mode, metrics)
  return [await studyModel.writeEntry(tx, result), ...changes]
}

function queueEntry(day, title, index, retry) {
  return {
    id: 'queue-' + day + '-' + String(index).padStart(8, '0'),
    kind: 'queue', day, title, track: 'DSA in Java',
    detail: index === 0 && retry ? 'retry' : '',
    minutes: 0, status: 'saved', revision: 0,
  }
}

export function createStudyService(db, now = Date.now) {
  async function load() {
    const today = studyDay(now())
    const startedOn = await studyModel.getOrCreateStartDate(db, today)
    const entries = await studyModel.listActiveEntries(db)
    return { today, startedOn, entries }
  }

  async function save(input) {
    const detailed = input?.attempt !== undefined
    if (detailed) fields(input, ['result', 'attempt'])
    const item = detailed ? input.result : input
    validateEntry(item, studyDay(now()))
    if (detailed) check(item.kind === 'dsa')
    const metrics = detailed ? validateAttempt(input.attempt) : undefined
    return db.transaction(async tx => {
      if (item.kind !== 'dsa') return studyModel.writeEntry(tx, item)
      await studyModel.lockLearner(tx)
      const changes = await saveResult(tx, item, detailed ? input.attempt.mode : 'edit', metrics)
      return detailed ? changes : changes[0]
    })
  }

  async function saveSession(session) {
    const { day, titles, result } = validateDsaSession(session, studyDay(now()))
    const metrics = session.attempt === undefined ? undefined : validateAttempt(session.attempt)
    return db.transaction(async tx => {
      // Today and the manual log share one lock so two tabs cannot create duplicate results.
      await studyModel.lockLearner(tx)
      const saved = await studyModel.queuedTitles(tx, day)
      const samePrefix = saved.every((title, i) => title === titles[i])
      if (!samePrefix || (saved.length === titles.length && result == null)) throw new HttpError(409)

      // Remember retry priority before a new result can change it.
      const retry = saved.length === 0 && (await studyModel.retryTitles(tx))
        .some(title => problemKey(title) === problemKey(titles[0]))
      const changes = []
      for (let i = saved.length; i < titles.length; i++) {
        const entry = queueEntry(day, titles[i], i, retry)
        changes.push(await studyModel.writeEntry(tx, entry))
      }
      if (result != null) changes.push(...await saveResult(tx, result, session.attempt?.mode ?? 'quick', metrics))
      return changes
    })
  }

  return { load, save, saveSession }
}
