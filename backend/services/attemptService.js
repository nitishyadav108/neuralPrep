import { randomUUID } from 'node:crypto'
import { currentAttemptId, emptyMetrics, solutionId } from '../../shared/attempt.js'
import { findEntry, lastAttemptDay, writeEntry } from '../models/studyModel.js'
import { check } from '../validators/common.js'

// The DSA result is the latest attempt. Save its previous version only on a retry.
// The title on metric rows is the stable problem ID, so a rename keeps the history.
export async function updateAttempts(tx, result, mode, metrics) {
  const previous = result.revision ? await findEntry(tx, result.id, 'dsa') : undefined
  check((previous?.revision ?? 0) === result.revision, 409)
  const retry = previous && (mode === 'new' || (mode === 'quick' && result.day !== previous.day))
  const id = currentAttemptId(result.id)
  const current = previous && await findEntry(tx, id, 'attempt')
  const changes = []
  if (retry) {
    check(result.day >= previous.day)
    // The revision establishes order between multiple attempts on the same date.
    const archivedId = 'attempt-' + String(previous.revision).padStart(10, '0') + '-' + randomUUID()
    changes.push(await writeEntry(tx, {
      ...previous, id: archivedId, kind: 'attempt', title: result.id, revision: 0,
      detail: current?.detail ?? JSON.stringify(emptyMetrics),
    }))
    if (previous.detail) {
      changes.push(await writeEntry(tx, {
        ...previous, id: solutionId(archivedId), kind: 'solution', revision: 0,
      }))
    }
  } else if (previous && result.day < previous.day) {
    const earliest = await lastAttemptDay(tx, result.id)
    check(!earliest || result.day >= earliest)
  }
  // Quick marks need no extra row until the learner supplies metrics.
  if (metrics || current) {
    const detail = metrics ? JSON.stringify(metrics) : retry ? JSON.stringify(emptyMetrics) : current.detail
    changes.push(await writeEntry(tx, {
      ...result, id, kind: 'attempt', title: result.id, detail, revision: current?.revision ?? 0,
    }))
  }
  return changes
}
