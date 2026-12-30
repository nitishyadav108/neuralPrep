import { HttpError } from '../utils/httpError.js'

export function check(condition, status = 400) {
  if (!condition) throw new HttpError(status)
}

export function fields(value, allowed) {
  check(value && typeof value === 'object' && !Array.isArray(value))
  check(Object.keys(value).every(key => allowed.includes(key)))
}

export function text(value, max) {
  check(typeof value === 'string' && value.length <= max && value.trim().length)
  return value.trim()
}
