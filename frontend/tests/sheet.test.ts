import test from 'node:test'
import assert from 'node:assert/strict'
import { aliases } from '../../shared/dsa-key.js'
import { dailyQuestions, findProblems, problemCatalog, problemKey, recordResult, suggestions } from '../src/dsa.ts'
import { sheetItems, sheetProblem, sheetStatus, topics, practices, sourceSetting, lessonRecord } from '../src/sheet.ts'
import { plan } from '../src/planner.ts'
import { DSA, SQL, entry, progress, reviews, withEntry, type Study } from '../src/study.ts'

const today='2027-01-04'
const study:Study={today,startedOn:today,entries:[]}
const active=withEntry(study,{...sourceSetting(study),detail:'a2z',revision:1})

test('A2Z has 20 topics, 453 unique practices, 42 lesson placements and only public resource links',()=>{
  assert.equal(topics.length,20)
  assert.equal(sheetItems.length,495)
  assert.equal(practices.length,453)
  assert.equal(new Set(practices.map(x=>x.key)).size,453)
  assert.equal(sheetItems.filter(x=>x.lesson).length,42)
  for(const item of sheetItems){
    assert.ok(item.title.length>0&&item.title.length<=160)
    assert.match(item.url,/^https:\/\/takeuforward\.org\/(practice\/dsa|blogs|prep-hub)\//)
    if(item.leetcode)assert.match(item.leetcode,/^https:\/\/leetcode\.com\/problems\/[\w-]+\/$/)
    if(item.video)assert.match(item.video,/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/)
  }
  assert.equal(sheetProblem('Two Sum')?.leetcode,'https://leetcode.com/problems/two-sum/')
  assert.equal(sheetProblem('Two Sum')?.level,'Basic')
})

test('alternate names match shared logs without combining distinct exercises at the same URL',()=>{
  for(const [alternate,canonical] of aliases){
    assert.equal(problemKey(alternate),problemKey(canonical))
    assert.ok(sheetProblem(alternate),alternate)
  }
  assert.notEqual(problemKey('Reverse a Doubly Linked List'),problemKey('Reverse Linked List'))
  assert.notEqual(problemKey('Course Schedule'),problemKey('Detect a Cycle in an Undirected Graph'))
  const prior=entry('dsa','legacy',today,DSA,'Merge Sorting',{status:'Solved',revision:3,detail:'Existing note'})
  const saved=withEntry(study,prior)
  const {matches,custom}=findProblems(problemCatalog(saved),'merge sorting',[])
  assert.equal(custom,'')
  assert.equal(matches[0].title,'Merge Sort')
  assert.equal(matches[0].status,'Solved')
  assert.equal(sheetStatus(saved).solved,1)
  assert.deepEqual(recordResult(saved,'Merge Sort','Revisit'),{...prior,status:'Revisit'})
  assert.ok(reviews(saved).some(row=>row.item.id==='review-dsa-legacy'))
})

test('switching the daily source is optional, skips solved work, prioritizes retries and preserves PL/SQL',()=>{
  assert.equal(sourceSetting(study).detail,'plan')
  assert.equal(suggestions(active).length,453)
  assert.deepEqual(plan(active)[0].questions,['Pattern 1','Pattern 2'])
  assert.deepEqual(plan(active)[1],plan(study)[1])
  assert.equal(plan(study)[1].track,SQL)
  const saved=withEntry(withEntry(active,recordResult(active,'Pattern 1','Solved')),recordResult(active,'Merge Sorting','Revisit'))
  assert.deepEqual(plan(saved)[0].questions,['Merge Sorting','Pattern 2'])
  const queue=entry('queue','first',today,DSA,'My own choice',{status:'saved'})
  for(const s of [active,study]){
    const pinned=withEntry(s,queue)
    assert.deepEqual(plan(pinned)[0].questions,dailyQuestions(pinned))
    assert.deepEqual(plan(pinned)[0].questions,['My own choice'])
  }
})

test('lesson completion is separate from solved problems and automatic practice',()=>{
  const item=sheetItems.find(x=>x.lesson)!
  const updated=withEntry(active,{...lessonRecord(active,item),status:'done'})
  assert.equal(sheetStatus(updated).read,1)
  assert.equal(sheetStatus(updated).solved,0)
  assert.equal(progress(updated.entries,DSA),0)
  assert.deepEqual(plan(updated),plan(active))
  assert.ok(!suggestions(updated).some(x=>x.title===item.title))
})
