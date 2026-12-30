import { once } from 'node:events'
import { createApp } from '../app.js'
import { checkFrontend } from '../routes/frontendRoutes.js'
import { memoryDatabase } from './memory.js'

await checkFrontend()
const db = memoryDatabase()
const server = createApp(db, { configured: () => false }).listen(18080, '127.0.0.1')
await once(server, 'listening')
console.log('NeuralPrep test server ready on 18080 with in-memory SQLite')
process.once('SIGTERM', () => server.close(() => db.close()))
