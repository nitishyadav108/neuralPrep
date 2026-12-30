import test from 'node:test'
import assert from 'node:assert/strict'
import {answer,exercises} from '../src/practice.ts'
test('guide gives hints without automatically revealing the answer',()=>{
  assert.equal(answer(0,'Why won’t this compile?',0),exercises[0].hints[0])
  assert.match(answer(0,'Show solution',1),/PUT_LINE\(v_count\);/)
  assert.match(answer(1,'What is length?',0),/JavaScript/)
  assert.deepEqual(exercises.map(ex=>ex.track),['PL/SQL','DSA in Java'])
})
test('short questions refer to the visible declaration without requiring a fixed prompt',()=>{
  assert.match(answer(0,'what does it declare',0),/v_count.*NUMBER.*5/)
  assert.match(answer(0,'What does DECLARE do in PL\/SQL?',0),/DECLARE introduces/)
  assert.match(answer(0,'What is declared?',0),/one local variable/)
  assert.match(answer(0,'Explain cursors in PL\/SQL.',0),/offline guide/)
  assert.match(answer(0,'Why do databases need indexes?',0),/Use Gemini/)
  assert.doesNotMatch(answer(0,'Give me a hint without revealing the solution',0),/PUT_LINE\(v_count\);/)
})
