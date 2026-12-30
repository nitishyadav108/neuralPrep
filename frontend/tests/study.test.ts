import { plan } from "../src/planner.ts"
import test from 'node:test'
import assert from 'node:assert/strict'
import {completion,DSA, SQL, entry, activity, streak, sqlDays, reviews, afterReview, progress, week, monday, shift, sum} from '../src/study.ts'
const today='2026-12-31'
const study={startedOn:today,today,entries:[]}
test('partial progress remains visible at both ends of the scale',()=>{
  assert.deepEqual([0,1,22,229,230,231].map(n=>completion(n,230)),[0,0.4,10,99.6,100,100])
})
test('work and off days have distinct blocks and budgets',()=>{
  assert.equal(sum(plan({...study,today:'2026-12-24',startedOn:'2026-12-24'}).map(b=>b.record.minutes)),60)
  assert.equal(sum(plan(study).map(b=>b.record.minutes)),60)
  const off=plan({...study,entries:[entry('plan',today,today,SQL,'Schedule',{status:'off'})]})
  assert.equal(sum(off.map(b=>b.record.minutes)),60)
  assert.notEqual(plan(study)[0].record.id,off[0].record.id)
  assert.equal(week({...study,today:shift(today,700)}),26)
  assert.equal(monday('2027-01-03'),'2026-12-28')
})
test('study totals avoid double counting focus time',()=>{
  const list=[entry('focus','f',today,SQL,'Timer',{minutes:15}),entry('task','t',today,SQL,'Syntax',{minutes:75})]
  assert.deepEqual(activity(list)[today],[0,75])
  assert.equal(streak(shift(today,1),sqlDays(list)),1)
  assert.equal(streak(shift(today,2),sqlDays(list)),0)
})
test('unique progress, schedules and review intervals survive year rollover',()=>{
  const entries=['Two Sum',' two sum '].map((s,i)=>entry('dsa',String(i),today,DSA,s,{status:'Solved'}))
  assert.equal(progress(entries,DSA),1)
  const first=reviews({...study,entries})[0]
  assert.equal(first.due,'2027-01-01')
  assert.equal(afterReview(first.item,today).status,'3')
  assert.equal(afterReview(first.item,today,true).status,'1')
})
