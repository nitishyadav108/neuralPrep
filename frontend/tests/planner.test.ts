import test from 'node:test'
import assert from 'node:assert/strict'
import { defaults, plan, preferences, preview, schedule, validWindow } from '../src/planner.ts'
import { DSA, SQL, entry, shift, sum, activity, withEntry, reviews, tracks } from '../src/study.ts'
import type { Entry } from '../src/study.ts'
import {dsaWeeks,plsqlLabs,dailyJava} from '../src/curriculum.ts'
import { dailyQuestions, findProblems, problemCatalog, recordResult, suggestions } from '../src/dsa.ts'
const today='2026-12-23'
const study={today,startedOn:today,entries:[] as Entry[]}
test('26 PL/SQL labs accompany the 230 unique Java DSA questions',()=>{
  assert.equal(dsaWeeks.length,26)
  assert.equal(new Set(plsqlLabs).size,26)
  const names=dsaWeeks.flat().map(name=>name.trim().toLowerCase())
  assert.equal(names.length,230)
  assert.equal(new Set(names).size,230)
})
test('all 182 days respect their budget, unique slots and breaks',()=>{
  for(let i=0;i<182;i++){
    const day={...study,today:shift(today,i)}
    const blocks=plan(day)
    assert.deepEqual(blocks.map(x=>x.track),[DSA,SQL])
    assert.equal(new Set(blocks.map(x=>x.record.id)).size,2)
    assert.equal(sum(blocks.map(x=>x.record.minutes)),schedule(day).budget)
    assert.ok(blocks.every(x=>x.items[0]&&x.record.minutes>=10))
    assert.equal(blocks[1].start+blocks[1].record.minutes,schedule(day).start+schedule(day).budget+10)
  }
  assert.deepEqual(plan(study).map(x=>x.record.minutes),[30,30])
  assert.deepEqual(preview(study).map(x=>x.type),['work','work','work','off','off','work','work'])
})
test('saved workdays, custom minutes, daily override and priority are applied together',()=>{
  const custom={...defaults,workdays:[1],offMinutes:95,offStart:510,priority:SQL}
  const record=entry('settings','planner',today,DSA,'Study preferences',{detail:JSON.stringify(custom),status:'saved'})
  const day={...study,entries:[record]}
  assert.deepEqual(preferences(day),custom)
  assert.equal(schedule(day).type,'off')
  assert.equal(plan(day)[0].start,510)
  assert.equal(sum(plan(day).map(b=>b.record.minutes)),95)
  assert.ok(plan(day)[1].record.minutes>plan(day)[0].record.minutes)
  assert.equal(schedule({...day,entries:[record,entry('plan',today,today,SQL,'Schedule',{status:'work'})]}).type,'work')
  assert.ok(!validWindow(1200,300)&&!validWindow(600,61)&&validWindow(1240,180))
})
test('Off day previews and saved overrides use the same hours for today only',()=>{
  const row=schedule(study).row
  const previous=withEntry(study,{...row,revision:1})
  const selected=withEntry(previous,{...row,status:'off',revision:1})
  assert.equal(schedule(previous).type,'work')
  assert.equal(selected.entries.length,1)
  assert.equal(plan(selected)[0].start,600)
  assert.equal(sum(plan(selected).map(b=>b.record.minutes)),60)
  const saved=withEntry(previous,{...row,status:'off',revision:2})
  assert.deepEqual(plan(saved),plan(selected))
  assert.deepEqual(preview(saved).slice(0,2).map(x=>x.type),['off','work'])
  assert.equal(schedule(withEntry(saved,{...row,status:'auto',revision:3})).type,'work')
})
test('completed blocks survive a template switch and a reduced budget',()=>{
  const first=plan(study,{...defaults,workMinutes:150})[0]
  const saved={...first.record,status:'done',revision:1}
  const day={...study,entries:[saved,entry('plan',today,today,SQL,'Schedule',{status:'off'})]}
  const recomputed=plan(day,{...defaults,offMinutes:300})
  assert.deepEqual(recomputed[0].record,saved)
  assert.deepEqual(recomputed[0].items,first.items)
  assert.equal(sum(recomputed.map(x=>x.record.minutes)),300)
  assert.equal(plan(day,{...defaults,offMinutes:60}).length,1)
  assert.deepEqual(activity(day.entries)[today],[75,0])
})
test('manual choices include the full curriculum, prior custom questions and existing results once',()=>{
  const prior=shift(today,-1)
  const catalog=problemCatalog({...study,entries:[
    entry('dsa','old',prior,DSA,' TWO SUM ',{status:'Solved',detail:'Complement map'}),
    entry('dsa','mine',prior,DSA,'Find the missing ID',{status:'Attempted'}),
    entry('queue','extra',prior,DSA,'Find the missing ID',{status:'saved'}),
    entry('queue','unsolved',prior,DSA,'Design a sliding window',{status:'saved'})
  ]})
  assert.equal(catalog.length,230+453-132+2)
  const {matches,custom}=findProblems(catalog,'  two Sum  ',[])
  assert.deepEqual(matches[0],{title:'Two Sum',week:1,status:'Solved'})
  assert.equal(custom,'')
  assert.equal(findProblems(catalog,'missing id',[]).matches[0].status,'Attempted')
  assert.equal(findProblems(catalog,'Design a sliding window',[]).matches.length,1)
})
test('custom titles are trimmed and cannot duplicate the draft or an existing question',()=>{
  const catalog=problemCatalog(study)
  assert.equal(findProblems(catalog,'   ',[]).custom,'')
  assert.equal(findProblems(catalog,'  My graph challenge  ',[]).custom,'My graph challenge')
  assert.equal(findProblems(catalog,' my graph challenge ',['My Graph Challenge']).custom,'')
  assert.equal(findProblems(catalog,' BiNaRy SeArCh ',[]).custom,'')
})
test('the DSA list grows beyond two, stays ordered, and resets on a new study day',()=>{
  const initial=plan(study)[0]
  const titles=initial.questions!.slice()
  assert.deepEqual(titles,['Two Sum','Best Time to Buy and Sell Stock'])
  for(let i=0;i<2;i++)titles.push(suggestions(study,titles)[0].title)
  const queue=titles.map((title,i)=>entry('queue',today+'-'+i,today,DSA,title,{status:'saved'})).reverse()
  const day={...study,entries:[...queue,...titles.map(title=>recordResult(study,title,'Solved'))]}
  assert.deepEqual(dailyQuestions(day),titles)
  assert.deepEqual(plan(day)[0].questions,titles)
  assert.equal(plan(day)[0].record.minutes,initial.record.minutes)
  assert.equal(plan(day)[0].record.title,'Solve 4 DSA problems')
  assert.deepEqual(activity(day.entries),{})
  const other=withEntry(day,{...schedule(day).row,status:'off'})
  assert.deepEqual(plan(other)[0].questions,titles)
  const tomorrow={...day,today:shift(today,1)}
  assert.deepEqual(dailyQuestions(tomorrow),[])
  assert.ok(plan(tomorrow)[0].questions!.every(x=>!titles.includes(x)))
  assert.deepEqual(preview(day)[0].blocks[0].questions,titles)
})

test('result corrections keep the same log and notes, and retries are offered once',()=>{
  const prior=entry('dsa','previous',shift(today,-1),DSA,' TWO SUM ',{status:'Revisit',detail:'Map',revision:2})
  const day=withEntry(study,prior)
  const result=recordResult(day,'Two Sum','Solved')
  assert.deepEqual(result,{...prior,day:today,status:'Solved'})
  assert.equal(suggestions(day).filter(x=>x.title.trim().toLowerCase()==='two sum').length,1)
  assert.equal(suggestions(day,['Two Sum'])[0].title,'Best Time to Buy and Sell Stock')
  assert.equal(suggestions(withEntry(day,result)).length,229)
  const first=entry('queue',today+'-0',today,DSA,prior.title.trim(),{status:'saved',detail:'retry'})
  const pinned=withEntry(withEntry(day,result),first)
  assert.equal(plan(pinned)[0].record.minutes,plan(day)[0].record.minutes)
})

test('extra DSA questions can use the next week, even on short days, without exceeding the pool',()=>{
  const titles=suggestions(study).map(x=>x.title)
  assert.equal(new Set(titles).size,230)
  assert.equal(suggestions(study,titles.slice(0,9))[0].week,2)
  assert.deepEqual(suggestions(study,titles),[])
  const brief={...defaults,workMinutes:60,priority:SQL}
  assert.equal(plan(study,brief)[0].questions!.length,1)
  const full={...study,entries:titles.map((title,i)=>entry('queue',today+'-'+String(i).padStart(3,'0'),today,DSA,title,{status:'saved'}))}
  const [block]=plan(full,brief)
  assert.deepEqual(block.questions,titles)
  assert.ok(block.record.detail.length<=4000)
  const complete={...study,entries:titles.map(title=>recordResult(study,title,'Solved'))}
  assert.equal(plan(complete)[0].questions,undefined)
})

test('dated Java problems and manual sessions stay independent from all other subjects',()=>{
  assert.deepEqual(tracks,[DSA,SQL])
  for(const [date,names] of Object.entries(dailyJava)){
    const day={...study,today:date}
    const blocks=plan(day)
    assert.deepEqual(blocks[0].questions,names)
    assert.deepEqual(blocks.map(block=>block.record.minutes),[30,30])
    assert.equal(blocks[1].track,SQL)
    const queued=entry('queue','p',date,DSA,'My custom question',{status:'saved'})
    assert.deepEqual(plan(withEntry(day,queued))[0].questions,['My custom question'])
  }
})
test('retired tracks never enter hours, reviews or priorities, and saved times are preserved',()=>{
  const entries=[
    entry('focus','legacy',today,'PostgreSQL','Old timer',{minutes:30}),
    entry('topic','legacy',today,'DevOps & SRE','Archived topic'),
    entry('review','legacy',today,'Java & Spring Boot','Archived review',{status:'1'}),
    entry('settings','planner',today,DSA,'Study preferences',{detail:JSON.stringify({...defaults,priority:'Operating systems',workMinutes:120})})
  ]
  const legacy={...study,entries}
  assert.deepEqual(activity(entries),{})
  assert.ok(reviews(legacy).every(row=>tracks.includes(row.item.track)))
  assert.equal(preferences(legacy).priority,'Auto')
  assert.deepEqual(plan(legacy).map(b=>b.record.minutes),[60,60])
})
test('solved problems and completed PL/SQL topics rotate out and completed legacy slots remain checked',()=>{
  const entries=[
    entry('dsa','solved',today,DSA,'Two Sum',{status:'Solved'}),
    entry('dsa','retry',today,DSA,'Revisit arrays',{status:'Revisit'}),
    entry('topic','sql',today,SQL,'DECLARE, BEGIN, END')
  ]
  const blocks=plan({...study,entries})
  assert.equal(blocks[0].items[0],'Revisit arrays')
  assert.ok(!blocks[0].items.includes('Two Sum'))
  assert.equal(blocks[1].items[0],'Variables and constants')
  const legacy=entry('task',today+'-work-2',today,SQL,'Cursors',{minutes:20,revision:1})
  const day=withEntry(study,legacy)
  assert.deepEqual(plan(day)[1].record,legacy)
  assert.equal(plan(day)[0].record.minutes,40)
})
