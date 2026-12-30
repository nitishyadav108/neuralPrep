import { HttpError } from '../utils/httpError.js'

export async function getOrCreateStartDate(db, today) {
  const query = 'SELECT started_on FROM learner WHERE id=1'
  let [profile] = await db.all(query)
  if (!profile) {
    try {
      await db.run('INSERT INTO learner (id,started_on) VALUES (1,?)', [today])
    } catch (error) {
      // A second tab may have opened on the same first visit.
      if (error.status !== 409) throw error
    }
    profile = (await db.all(query))[0]
  }
  return profile.started_on
}

export function listActiveEntries(db) {
  return db.all(`SELECT id,kind,study_day AS day,title,track,detail,minutes,status,revision
    FROM study_entry WHERE track IN ('DSA in Java','PL/SQL')
    AND kind NOT IN ('project','interview') ORDER BY study_day DESC,id`)
}

// All writes and their checks use the transaction connection supplied by the service.
export async function lockLearner(tx) {
  const rows = await tx.allForUpdate('SELECT id FROM learner WHERE id=1')
  if (!rows.length) throw new HttpError(409)
}

export async function otherResultTitles(tx, id) {
  const rows = await tx.all("SELECT title FROM study_entry WHERE kind='dsa' AND id<>?", [id])
  return rows.map(row => row.title)
}

export async function findEntry(tx, id, kind) {
  const [row] = await tx.all(`SELECT id,kind,study_day AS day,title,track,detail,minutes,status,revision
    FROM study_entry WHERE id=? AND kind=?`, [id, kind])
  return row
}

export async function lastAttemptDay(tx, problemId) {
  const [row] = await tx.all(`SELECT MAX(study_day) AS day FROM study_entry
    WHERE kind='attempt' AND title=? AND id LIKE 'attempt-%'`, [problemId])
  return row.day
}

export async function queuedTitles(tx, day) {
  const rows = await tx.all("SELECT title FROM study_entry WHERE kind='queue' AND study_day=? ORDER BY id", [day])
  return rows.map(row => row.title)
}

export async function retryTitles(tx) {
  const rows = await tx.all(`SELECT title FROM study_entry WHERE kind='dsa'
    AND status IN ('Attempted','Revisit')`)
  return rows.map(row => row.title)
}

export async function writeEntry(tx, item) {
  const { id, kind, day, track, detail, minutes, status, revision } = item
  const title = item.title.trim()
  const values = [day, title, track, detail, minutes, status]
  if (revision === 0) {
    await tx.run(`INSERT INTO study_entry (id,kind,study_day,title,track,detail,minutes,status,revision)
      VALUES (?,?,?,?,?,?,?,?,1)`, [id, kind, ...values])
  } else {
    const changed = await tx.run(`UPDATE study_entry SET study_day=?,title=?,track=?,detail=?,
      minutes=?,status=?,revision=revision+1 WHERE id=? AND kind=? AND revision=?`,
      [...values, id, kind, revision])
    if (changed !== 1) throw new HttpError(409)
  }
  return { ...item, title, revision: revision + 1 }
}
