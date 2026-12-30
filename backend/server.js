import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { createApp } from './app.js'
import { checkFrontend } from './routes/frontendRoutes.js'
import { connect } from './config/db.js'
import { createGemini } from './providers/gemini.js'

async function main() {
  await checkFrontend()
  const db = await connect()
  try {
    const app = createApp(db, createGemini(fileURLToPath(new URL('../.local', import.meta.url))))
    if (process.argv[2] === '--check') {
      await db.close()
      console.log('Node.js, built frontend and private MySQL tables are ready.')
      return
    }
    const server = app.listen(8080, '127.0.0.1')
    await once(server, 'listening')
    console.log('NeuralPrep is running on Node.js at http://127.0.0.1:8080')
    const stop = () => server.close(() => db.close())
    process.once('SIGTERM', stop)
    process.once('SIGINT', stop)
  } catch (error) {
    await db.close()
    throw error
  }
}

main().catch(error => {
  if (error.code === 'EADDRINUSE') {
    console.error('Port 8080 is already in use. Check ./scripts/restart --check.')
  } else {
    console.error('Could not start NeuralPrep. Check ./scripts/build -o and ./scripts/database status.')
  }
  process.exitCode = 1
})
