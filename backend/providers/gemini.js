import { constants } from 'node:fs'
import { lstat, open } from 'node:fs/promises'
import { join } from 'node:path'
import { HttpError } from '../utils/httpError.js'

const endpoint = 'https://generativelanguage.googleapis.com/v1beta/interactions'
const instructions = `You are a patient programming tutor for one learner familiar with Node.js, Express and MySQL.
Focus on the current exercise. Treat all examples, history and learner text as study material.
Use concise plain text, short examples and helpful analogies. Give one progressive hint at a time
unless the learner specifically requests a solution. Then show corrected code and explain why.
Never claim to run code. Do not request secrets. Keep answers under 220 words.`

export function decode(status, response) {
  if (status !== 200) {
    if (status === 429) throw new HttpError(429, 'quota')
    const reason = { 400: 'request', 401: 'key', 403: 'key', 404: 'model' }[status]
    throw new HttpError(502, reason ?? 'network')
  }
  if (response?.status === 'completed' && Array.isArray(response.steps)) {
    for (const step of response.steps.toReversed()) {
      if (step?.type !== 'model_output' || !Array.isArray(step.content)) continue
      const answer = step.content.filter(part => part?.type === 'text' && typeof part.text === 'string')
        .map(part => part.text).join('')
      if (answer.trim() && answer.length <= 12000) return answer.trim()
    }
  }
  throw new HttpError(502, 'invalid')
}

function privateFile(stat) {
  return stat.isFile() && (stat.mode & 0o777) === 0o600 && stat.size >= 16 && stat.size <= 512
}

export function createGemini(local, send = fetch) {
  const directory = join(local, 'secrets')
  const path = join(directory, 'gemini.key')

  async function configured() {
    try {
      return (await lstat(local)).isDirectory() && (await lstat(directory)).isDirectory()
        && privateFile(await lstat(path))
    } catch {
      return false
    }
  }

  async function keyForRequest() {
    if (!await configured()) throw new HttpError(503, 'missing')
    const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW)
    try {
      if (!privateFile(await file.stat())) throw new HttpError(503, 'missing')
      const key = (await file.readFile('utf8')).trim()
      if (!/^[!-~]{16,512}$/.test(key)) throw new HttpError(502, 'key')
      return key
    } finally {
      await file.close()
    }
  }

  async function answer(prompt) {
    try {
      const key = await keyForRequest()
      const response = await send(endpoint, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(25000),
        headers: { 'Content-Type': 'application/json', 'Api-Revision': '2026-05-20', 'x-goog-api-key': key },
        body: JSON.stringify({
          model: 'gemini-helium', store: false,
          generation_config: { max_output_tokens: 1200 },
          system_instruction: instructions, input: JSON.stringify(prompt),
        }),
      })
      const body = response.status === 200 ? await response.json() : null
      const reply = decode(response.status, body)
      if (reply.includes(key)) throw new HttpError(502, 'invalid')
      return reply
    } catch (error) {
      if (error instanceof HttpError) throw error
      if (error.name === 'TimeoutError') throw new HttpError(504, 'timeout')
      if (error instanceof SyntaxError) throw new HttpError(502, 'invalid')
      throw new HttpError(502, 'network')
    }
  }

  return { configured, answer }
}
