import { check, fields, text } from './common.js'

export function validateExercise(exercise) {
  check(['plsql', 'arrays'].includes(exercise))
}

export function validateQuestion(exercise, input) {
  validateExercise(exercise)
  fields(input, ['shareWithGemini', 'question', 'example'])
  check(input.shareWithGemini === true)
  const question = text(input.question, 1600)
  text(input.example, 2000)
  return { question, example: input.example }
}
