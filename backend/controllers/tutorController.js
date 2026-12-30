export function createTutorController(tutorService) {
  async function getSession(req, res) {
    const session = await tutorService.session(req.params.exercise)
    res.json(session)
  }

  async function askQuestion(req, res) {
    const turn = await tutorService.ask(req.params.exercise, req.body)
    res.json(turn)
  }

  return { getSession, askQuestion }
}
