export async function recentTurns(db, exercise, size) {
  // Only the two internal limits appear in SQL. Bind the user-supplied exercise.
  const limit = size === 3 ? '3' : '16'
  const rows = await db.all('SELECT question,reply FROM tutor_turn WHERE exercise=? ORDER BY id DESC LIMIT ' + limit,
    [exercise])
  return rows.reverse()
}

export async function countTurnsSince(db, timestamp) {
  const [row] = await db.all('SELECT COUNT(*) AS total FROM tutor_turn WHERE created_at>=?', [timestamp])
  return row.total
}

export function saveTurn(db, exercise, question, reply, timestamp) {
  return db.run('INSERT INTO tutor_turn (exercise,question,reply,created_at) VALUES (?,?,?,?)',
    [exercise, question, reply, timestamp])
}
