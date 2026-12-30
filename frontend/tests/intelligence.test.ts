import test from 'node:test'
import assert from 'node:assert/strict'
import { currentAttemptId, emptyMetrics, solutionId } from '../../shared/attempt.js'
import { firstReviewInterval } from '../src/attempts.ts'
import { problemIntelligence, practiceNext, reviewLabel } from '../src/intelligence.ts'
import { activity, DSA, entry, progress, reviews, shift, type Entry } from '../src/study.ts'

const today='2026-12-31'
const study=(...entries:Entry[])=>({today,startedOn:today,entries})
const result=entry('dsa','x',today,DSA,'Two Sum',{status:'Solved',revision:13})
const current=(item:Entry,confidence:number,minutes=12)=>entry('attempt','current',item.day,DSA,item.id,{
  id:currentAttemptId(item.id),status:item.status,detail:JSON.stringify({ ...emptyMetrics,confidence,minutes,complexity:'O(n)' }),
})

test('untracked and unstarted problems have no invented timings, attempts or ratings',()=>{
  const unstarted=problemIntelligence(study(),'Two Sum')
  assert.equal(unstarted.history.length,0)
  assert.equal(unstarted.topic,'Arrays')
  const legacy=problemIntelligence(study(result),' two SUM ')
  assert.equal(legacy.history.length,1)
  assert.equal(legacy.latest?.minutes,null)
  assert.equal(legacy.best,undefined)
  assert.equal(legacy.saved,null)
  assert.equal(legacy.due,'2027-01-01')
  assert.equal(problemIntelligence(study(),'My own problem').topic,'Custom problem')
})

test('stable history uses real first and last times and only ranks solved complexity',()=>{
  const first=entry('attempt','0000000005-one',today,DSA,result.id,{
    status:'Solved',detail:JSON.stringify({...emptyMetrics,minutes:32,complexity:'O(n²)',mistake:'Duplicates'}),
  })
  const second=entry('attempt','0000000011-two',today,DSA,result.id,{
    status:'Attempted',detail:JSON.stringify({...emptyMetrics,complexity:'O(1)'}),
  })
  const solution=entry('solution','one',today,DSA,'Old name',{id:solutionId(first.id),detail:'Approach one'})
  const state=study(second,result,current(result,4),first,solution)
  const info=problemIntelligence(state,result.title)
  assert.equal(info.first.detail,'Approach one')
  assert.equal(info.first.mistake,'Duplicates')
  assert.equal(info.history.length,3)
  assert.equal(info.best,'O(n)')
  assert.equal(info.saved,20)
  assert.equal(info.latest?.confidence,4)
  assert.equal(progress(state.entries,DSA),1)
  assert.deepEqual(activity(state.entries),{})
})

test('confidence drives the shared review date and an explicit review takes precedence',()=>{
  assert.deepEqual([1,2,3,4,5].map(firstReviewInterval),['1','1','3','7','14'])
  const state=study(result,current(result,4))
  const info=problemIntelligence(state,result.title)
  assert.equal(info.due,shift(today,7))
  assert.equal(info.due,reviews(state).find(r=>r.item.id==='review-dsa-x')?.due)
  assert.equal(reviewLabel(today,info.due!),'In 7 days')
  const review=entry('review',result.id,today,DSA,result.title,{status:'3',revision:2})
  assert.equal(problemIntelligence(study(...state.entries,review),result.title).due,shift(today,3))
  const old={...review,day:shift(today,-5)}
  const reset=reviews(study(...state.entries,old)).find(r=>r.item.id===review.id)
  assert.equal(reset?.item.revision,2)
  assert.equal(reset?.due,info.due)
})

test('recommendations respect status, confidence, due dates, aliases and the selected source',()=>{
  const a={...result,day:shift(today,-7)}
  const b={...a,id:'dsa-other',title:'Merge Sorting'}
  const state=study(a,current(a,3),b,current(b,2))
  assert.equal(practiceNext(state)?.title,b.title)
  assert.match(practiceNext(state)!.reason,/2\/5/)
  assert.equal(problemIntelligence(state,'Merge Sort').latest?.confidence,2)
  assert.equal(practiceNext(study({...a,status:'Revisit'},{...b,status:'Attempted'}))?.title,a.title)
  assert.notEqual(practiceNext(study(result,current(result,5)))?.title,result.title)
  assert.match(practiceNext(study(entry('settings','dsa-source',today,DSA,'Source',{detail:'a2z'})))!.reason,/A2Z/)
})
