import { problemKey } from '../../shared/dsa-key.js'
import { HttpError } from '../utils/httpError.js'
import { check, fields, text } from './common.js'

function date(value) {
  check(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value))
  const time = Date.parse(value)
  check(Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value)
}

const tracks = ['DSA in Java', 'PL/SQL']

function studyWindow(start, minutes) {
  check(Number.isInteger(start) && start >= 0 && Number.isInteger(minutes))
  check(minutes >= 60 && minutes <= 480 && minutes % 5 === 0 && start + minutes + 10 <= 1440)
}

function plannerSettings(detail) {
  let settings
  try {
    settings = JSON.parse(detail)
  } catch {
    throw new HttpError(400)
  }
  fields(settings, ['workdays', 'workStart', 'workMinutes', 'offStart', 'offMinutes', 'priority'])
  const { workdays, workStart, workMinutes, offStart, offMinutes, priority } = settings
  check(Array.isArray(workdays) && workdays.length <= 7 && new Set(workdays).size === workdays.length)
  check(workdays.every(day => Number.isInteger(day) && day >= 0 && day <= 6))
  check(priority === 'Auto' || tracks.includes(priority))
  studyWindow(workStart, workMinutes)
  studyWindow(offStart, offMinutes)
}

export function validateEntry(item, today) {
  fields(item, ['id', 'kind', 'day', 'title', 'track', 'detail', 'minutes', 'status', 'revision'])
  const { id, kind, day, title, track, detail, minutes, status, revision } = item
  check(typeof id === 'string' && /^[a-z0-9-]{1,96}$/.test(id))
  check(typeof kind === 'string' && id.startsWith(kind + '-') && tracks.includes(track))
  date(day)
  check(day >= '2000-01-01' && day <= today)
  text(title, 160)
  check(typeof detail === 'string' && detail.length <= 4000)
  check(Number.isInteger(revision) && revision >= 0 && revision < 2147483647)
  check(Number.isInteger(minutes) && minutes <= 720)
  check(kind === 'task' || kind === 'focus' ? minutes > 0 : minutes === 0)
  const toggle = status === 'open' || status === 'done'
  switch (kind) {
    case 'settings':
      if (id === 'settings-dsa-source') {
        return check(track === 'DSA in Java' && status === 'saved' && ['plan', 'a2z'].includes(detail))
      }
      check(id === 'settings-planner' && status === 'saved')
      return plannerSettings(detail)
    case 'plan':
      return check(id === 'plan-' + day && ['auto', 'work', 'off'].includes(status))
    case 'task':
    case 'practice':
      return check(id.startsWith(kind + '-' + day + '-') && toggle)
    case 'focus':
      return check(status === 'done')
    case 'note':
      return check(id === 'note-' + day && status === 'saved')
    case 'review':
      return check(['1', '3', '7', '14', '30'].includes(status))
    case 'dsa':
      return check(track === 'DSA in Java' && ['Attempted', 'Solved', 'Revisit'].includes(status))
    case 'syntax':
      return check(track === 'PL/SQL' && toggle)
    case 'bookmark':
    case 'topic':
      return check(toggle)
    default:
      // Queue positions are assigned by the server. Archived kinds stay read-only.
      throw new HttpError(400)
  }
}

export function validateDsaSession(session, today) {
  fields(session, ['day', 'problems', 'result', 'attempt'])
  const { day, problems, result } = session
  check(session.attempt === undefined || result != null)
  date(day)
  check(day === today, 409)
  check(Array.isArray(problems) && problems.length > 0)
  const titles = problems.map(title => text(title, 160))
  const names = new Set(titles.map(problemKey))
  check(names.size === titles.length)
  if (result != null) {
    validateEntry(result, day)
    check(result.kind === 'dsa' && result.day === day && names.has(problemKey(result.title)))
  }
  return { day, titles, result }
}
