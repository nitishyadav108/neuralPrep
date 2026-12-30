import { Router } from 'express'

// app.js mounts this router at /api.
export function apiRoutes(study, tutor) {
  const router = Router()

  router.get('/study', study.loadStudy)
  router.put('/entries', study.saveEntry)
  router.put('/dsa-session', study.saveDsaSession)

  router.get('/tutor/:exercise', tutor.getSession)
  router.post('/tutor/:exercise', tutor.askQuestion)

  return router
}
