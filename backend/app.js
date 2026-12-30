import express from 'express'
import { createStudyController } from './controllers/studyController.js'
import { createTutorController } from './controllers/tutorController.js'
import { localAccess } from './middleware/localAccess.js'
import { errorHandler } from './middleware/errorHandler.js'
import { apiRoutes } from './routes/apiRoutes.js'
import { frontendRoutes } from './routes/frontendRoutes.js'
import { createStudyService } from './services/studyService.js'
import { createTutorService } from './services/tutorService.js'

export function createApp(db, provider, now = Date.now) {
  const app = express()

  // One instance per app keeps tutor limits shared across requests.
  const studyService = createStudyService(db, now)
  const tutorService = createTutorService(db, provider, now)
  const studyController = createStudyController(studyService)
  const tutorController = createTutorController(tutorService)

  app.disable('x-powered-by')
  app.disable('etag')
  app.use(localAccess)
  app.use('/api', express.json({ limit: '1mb', inflate: false }), apiRoutes(studyController, tutorController))
  app.use(frontendRoutes())
  app.use((req, res) => res.sendStatus(404))
  app.use(errorHandler)
  return app
}
