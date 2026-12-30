export function createStudyController(studyService) {
  async function loadStudy(req, res) {
    const study = await studyService.load()
    res.json(study)
  }

  async function saveEntry(req, res) {
    const saved = await studyService.save(req.body)
    res.json(saved)
  }

  async function saveDsaSession(req, res) {
    const changes = await studyService.saveSession(req.body)
    res.json(changes)
  }

  return { loadStudy, saveEntry, saveDsaSession }
}
