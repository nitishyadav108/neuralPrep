import { complexities } from '../../shared/attempt.js'
import { check, fields } from './common.js'

export function validateAttempt(attempt) {
  fields(attempt, ['mode', 'minutes', 'confidence', 'complexity', 'mistake'])
  const { mode, minutes, confidence, complexity, mistake } = attempt
  check(mode === 'new' || mode === 'edit')
  check(minutes === null || (Number.isInteger(minutes) && minutes >= 1 && minutes <= 720))
  check(confidence === null || (Number.isInteger(confidence) && confidence >= 1 && confidence <= 5))
  check(complexity === '' || complexities.includes(complexity))
  check(typeof mistake === 'string' && mistake.length <= 500)
  return { minutes, confidence, complexity, mistake: mistake.trim() }
}
