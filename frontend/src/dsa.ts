import { dsaWeeks } from './curriculum.ts'
import { DSA, difference, entry, week } from './study.ts'
import type { Entry, Study } from './study.ts'

import { problemKey } from '../../shared/dsa-key.js'
import { followsSheet, practices, sheetProblem } from './sheet.ts'
export { problemKey }

type ProblemChoice={title:string,week?:number,status?:string}

// Keep logged problems and curriculum titles in one searchable list.
export function problemCatalog(study:Study) {
  const options=new Map<string,ProblemChoice>()
  dsaWeeks.forEach((row,i)=>{
    for(const title of row)options.set(problemKey(title),{title,week:i+1})
  })
  for(const item of practices){
    if(!options.has(item.key))options.set(item.key,{title:item.title})
  }
  for(const x of study.entries){
    if(x.kind!=='dsa'&&x.kind!=='queue')continue
    const id=problemKey(x.title)
    const option=options.get(id)??{title:x.title.trim()}
    if(x.kind==='dsa')option.status=x.status
    options.set(id,option)
  }
  return [...options.values()]
}

export function findProblems(catalog:ProblemChoice[],query:string,selected:string[]) {
  const term=problemKey(query)
  const matches=catalog.filter(x=>problemKey(x.title).includes(term)||
    sheetProblem(x.title)?.alias.toLowerCase().includes(term))
  const exact=matches.some(x=>problemKey(x.title)===term)
  if(term)matches.sort((a,b)=>Number(problemKey(b.title)===term)-Number(problemKey(a.title)===term))
  const custom=term&&!exact&&!selected.some(x=>problemKey(x)===term)?query.trim():''
  return {matches,custom}
}

export function dailyQuestions({entries,today}:Study) {
  return entries.filter(x=>x.kind==='queue'&&x.day===today)
    .sort((a,b)=>a.id.localeCompare(b.id)).map(x=>x.title)
}

export function problemLog(study:Study,title:string) {
  return study.entries.find(x=>x.kind==='dsa'&&problemKey(x.title)===problemKey(title))
}

export function recordResult(study:Study,title:string,status:string):Entry {
  const current=problemLog(study,title)
  return current ? {...current,day:study.today,status}
    : entry('dsa',crypto.randomUUID(),study.today,DSA,title,{status})
}

// A session can continue into another week's pool when the current week runs out.
export function suggestions(study:Study,assigned:string[]=[]) {
  const sheet=followsSheet(study)
  const log=study.entries.filter(x=>x.kind==='dsa')
  const seen=new Set(assigned.map(problemKey))
  for(const x of log)if(x.status==='Solved')seen.add(problemKey(x.title))
  const retry=log.filter(x=>x.status==='Revisit'||x.status==='Attempted')
    .sort((a,b)=>Number(b.status==='Revisit')-Number(a.status==='Revisit')||a.day.localeCompare(b.day)||a.id.localeCompare(b.id))
  const choices:{title:string,week?:number}[]=[]
  function include(title:string,week?:number){
    if(seen.has(problemKey(title)))return
    seen.add(problemKey(title))
    choices.push({title,week})
  }
  for(const x of retry)if(!sheet||sheetProblem(x.title))include(x.title)
  if(sheet){
    for(const item of practices)include(item.title)
    return choices
  }
  const day=Math.max(0,difference(study.today,study.startedOn))%7
  const current=week(study)-1
  for(let i=0;i<dsaWeeks.length;i++){
    const index=(current+i)%dsaWeeks.length
    const pool=dsaWeeks[index]
    const offset=i===0?day*2%pool.length:0
    for(let j=0;j<pool.length;j++)include(pool[(offset+j)%pool.length],index+1)
  }
  return choices
}

export const problemGoal=(count:number)=>'Solve '+count+' DSA problem'+(count===1?'':'s')
