import { readFile } from 'node:fs/promises'
import mysql from 'mysql2/promise'
import { HttpError } from '../utils/httpError.js'

function statements(connection) {
  return {
    async all(sql, values = []) {
      const [rows] = await connection.execute(sql, values)
      return rows
    },
    async run(sql, values = []) {
      try {
        const [result] = await connection.execute(sql, values)
        return result.affectedRows
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') throw new HttpError(409)
        throw error
      }
    },
    allForUpdate(sql, values = []) {
      return this.all(sql + ' FOR UPDATE', values)
    },
  }
}

export function database(pool) {
  return {
    ...statements(pool),
    async transaction(action) {
      const connection = await pool.getConnection()
      try {
        await connection.beginTransaction()
        const result = await action(statements(connection))
        await connection.commit()
        return result
      } catch (error) {
        try {
          await connection.rollback()
        } catch {
          connection.destroy()
        }
        throw error
      } finally {
        connection.release()
      }
    },
    close: () => pool.end(),
  }
}

// Only the production entry point opens the existing, private project database.
export async function connect() {
  const directory = new URL('../../.local/mysql/', import.meta.url)
  const pool = mysql.createPool({
    host: '127.0.0.1', port: 33307, user: 'neuralprep', database: 'neuralprep',
    password: await readFile(new URL('config/spring.datasource.password', directory), 'utf8'),
    ssl: {
      ca: await readFile(new URL('data/ca.pem', directory)),
      rejectUnauthorized: true,
    },
    dateStrings: true,
    charset: 'UTF8MB4',
    connectionLimit: 4,
    connectTimeout: 5000,
    queueLimit: 32,
    multipleStatements: false,
  })
  const db = database(pool)
  try {
    // Read-only readiness check. Never run migrations on an existing learner database.
    await db.all('SELECT id,started_on FROM learner LIMIT 0')
    await db.all('SELECT id,kind,study_day,title,track,detail,minutes,status,revision FROM study_entry LIMIT 0')
    await db.all('SELECT id,exercise,question,reply,created_at FROM tutor_turn LIMIT 0')
    return db
  } catch (error) {
    await db.close()
    throw error
  }
}
