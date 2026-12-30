import { dailyJava, plsqlLabs } from './curriculum.ts'
import { followsSheet } from './sheet.ts'
import { dailyQuestions, problemGoal, problemLog, suggestions } from './dsa.ts'
import { DSA, SQL, done, entry, iso, outline, shift, week } from './study.ts'
import type { Entry, Study, Track } from './study.ts'

export type Settings = {
  workdays:number[]
  workStart:number
  workMinutes:number
  offStart:number
  offMinutes:number
  priority:'Auto' | Track
}
export const defaults:Settings = {
  workdays:[1,2,3,4,5], workStart:1200, workMinutes:60,
  offStart:600, offMinutes:60, priority:'Auto'
}
export const settingsId = 'settings-planner'
export const settingRecord = (study:Study) => study.entries.find(x=>x.id===settingsId)
export function preferences(study:Study):Settings {
  const row=settingRecord(study)
  if (!row) return defaults
  try {
    const saved=JSON.parse(row.detail) as Settings
    if(!Array.isArray(saved.workdays)||!validWindow(saved.workStart,saved.workMinutes)||
        !validWindow(saved.offStart,saved.offMinutes))return defaults
    return {...saved,priority:saved.priority===DSA||saved.priority===SQL?saved.priority:'Auto'}
  } catch { return defaults }
}
export function validWindow(start:number, minutes:number) {
  return Number.isInteger(start) && start>=0 && Number.isInteger(minutes) && minutes>=60 &&
    minutes<=480 && minutes%5===0 && start+minutes+10<=1440
}
export function schedule(study:Study, settings=preferences(study)) {
  const {today,entries}=study
  const row=entries.find(x=>x.id==='plan-'+today) ?? entry('plan',today,today,SQL,'Schedule',{status:'auto'})
  const automatic=settings.workdays.includes(iso(today).getUTCDay())?'work':'off'
  const type=row.status==='auto'?automatic:row.status==='off'?'off':'work'
  return {row, type, automatic, start:type==='off'?settings.offStart:settings.workStart,
    budget:type==='off'?settings.offMinutes:settings.workMinutes}
}

type Lesson = {track:Track,title:string,label:string,items:string[],reason:string}
export type Block = Lesson & {record:Entry,start:number,questions?:string[]}

function javaPractice(study:Study,minutes:number):Lesson {
  const queued=dailyQuestions(study)
  const sheet=followsSheet(study)
  const assigned=sheet?undefined:dailyJava[study.today]
  const unsolved=assigned?.filter(title=>problemLog(study,title)?.status!=='Solved')??[]
  const count=assigned?.length??(minutes<30?1:2)
  const extra=suggestions(study,unsolved).slice(0,count-unsolved.length)
  const items=queued.length?queued:[...unsolved,...extra.map(item=>item.title)]
  const reason=queued.length?'Today’s questions':sheet?'Striver’s A2Z':unsolved.length?'Java practice':
    extra.length&&!extra[0].week?'From your DSA log':outline(extra[0]?.week??week(study))[0]
  return {track:DSA,label:DSA,reason,title:items.length?problemGoal(items.length):'Compare two Java solutions',
    items:items.length?items:['Compare time and space costs for two solutions.']}
}

function plsqlPractice(study:Study):Lesson {
  const n=week(study)
  const completed=new Set(study.entries.filter(x=>x.track===SQL&&done(x)&&
    ['topic','syntax','practice'].includes(x.kind)).map(x=>x.title.trim().toLowerCase()))
  const order=Array.from({length:plsqlLabs.length},(_,i)=>(n-1+i)%plsqlLabs.length+1)
  const target=order.find(i=>!completed.has(outline(i)[1].toLowerCase()))
  const index=target??n
  const title=outline(index)[1]
  return {track:SQL,label:SQL,title,items:[title,plsqlLabs[index-1]],
    reason:target?'Week '+index+' · Oracle PL/SQL':'Recall practice'}
}

function snapshot(record:Entry):Lesson {
  const fallback={title:record.title,track:record.track,label:record.track,items:[record.title],reason:'Completed'}
  try {
    const data=JSON.parse(record.detail)
    if(Array.isArray(data.items)&&data.items.every((s:unknown)=>typeof s==='string')&&data.items.length)
      return {...fallback,items:data.items}
  } catch { /* Earlier versions saved just the title. */ }
  return fallback
}

export function plan(study:Study, settings=preferences(study)):Block[] {
  const {today,entries}=study
  const {type,start,budget}=schedule(study,settings)
  // Keep existing DSA and PL/SQL slot IDs. Never reuse another track's old slot.
  const slots=[{track:DSA,key:'0'},{track:SQL,key:'2'}] as const
  const previous=slots.map(({track,key})=>{
    const lookup=(mode:string)=>entries.find(x=>x.track===track&&x.id==='task-'+today+'-'+mode+'-'+key)
    const current=lookup(type)
    const other=lookup(type==='work'?'off':'work')
    return done(current)?current:done(other)?other:current
  })
  const share=settings.priority===DSA?2/3:settings.priority===SQL?1/3:1/2
  const javaMinutes=Math.round(budget*share/5)*5
  const times=[javaMinutes,budget-javaMinutes]
  previous.forEach((item,i)=>{
    if(!item||!done(item))return
    times[i]=item.minutes
    if(!done(previous[1-i]))times[1-i]=Math.max(0,budget-item.minutes)
  })
  const lessons=[javaPractice(study,times[0]),plsqlPractice(study)]
  const blocks:Block[]=[]
  let next=start
  lessons.forEach((lesson,i)=>{
    const saved=previous[i]
    const locked=saved&&done(saved)
    const pinned=i===0&&dailyQuestions(study).length>0
    if(!locked&&times[i]<5)return
    const block=locked&&!pinned?snapshot(saved):lesson
    const record=locked?(pinned?{...saved,title:block.title}:saved):entry('task',today+'-'+type+'-'+slots[i].key,today,block.track,block.title,{
      status:'open',minutes:times[i],revision:saved?.revision??0,
      detail:JSON.stringify({label:block.label,items:pinned?[]:block.items})
    })
    const questions=i===0&&(pinned||block.title===problemGoal(block.items.length))?block.items:undefined
    blocks.push({...block,record,start:next,questions})
    next+=record.minutes+10
  })
  return blocks
}

export function preview(study:Study,settings=preferences(study)) {
  return Array.from({length:7},(_,i)=>{
    const today=shift(study.today,i)
    const day={...study,today}
    const {type,start,budget}=schedule(day,settings)
    const blocks=plan(day,settings)
    return {today,type,start,budget,blocks}
  })
}
