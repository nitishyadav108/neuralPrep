import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { HttpError } from '../utils/httpError.js'

export function memoryDatabase() {
  const db = new DatabaseSync(':memory:')
  const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8')
  db.exec(schema.replace('BIGINT AUTO_INCREMENT PRIMARY KEY', 'INTEGER PRIMARY KEY'))
  const tx = {
    all: (sql, values = []) => db.prepare(sql).all(...values).map(row => ({ ...row })),
    run(sql, values = []) {
      try {
        return db.prepare(sql).run(...values).changes
      } catch (error) {
        if (error.errcode === 1555 || error.errcode === 2067) throw new HttpError(409)
        throw error
      }
    },
    allForUpdate(sql, values) {
      // BEGIN IMMEDIATE already serializes writers on this SQLite connection.
      return this.all(sql, values)
    },
  }
  // The single test connection must never serve a read midway through a transaction.
  let tail = Promise.resolve()
  function enqueue(action) {
    const pending = tail.then(action)
    tail = pending.catch(() => {})
    return pending
  }
  return {
    all: (...args) => enqueue(() => tx.all(...args)),
    run: (...args) => enqueue(() => tx.run(...args)),
    transaction: action => enqueue(async () => {
      db.exec('BEGIN IMMEDIATE')
      try {
        const value = await action(tx)
        db.exec('COMMIT')
        return value
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    }),
    close: () => db.close(),
  }
}
