import { problemKey } from '../../shared/dsa-key.js'
import { firstReviewInterval, latestMetrics, type AttemptInput } from './attempts.ts'

export const tracks = ['DSA in Java','PL/SQL'] as const
export type Track = typeof tracks[number]
export const [DSA, SQL] = tracks
export const goals = {[DSA]:230,[SQL]:30}
export function completion(count:number,goal:number) {
  const percentage = Math.min(100, count * 100 / goal)
  return percentage > 0 && (percentage < 1 || percentage > 99)
    ? Math.round(percentage * 10) / 10 : Math.round(percentage)
}
export const results = ['Attempted','Solved','Revisit']
export type Kind = 'dsa' | 'attempt' | 'solution' | 'settings' | 'task' | 'note' | 'syntax' | 'topic' | 'practice' | 'plan' | 'review' | 'bookmark' | 'focus' | 'queue'
export type Entry = {id:string, kind:Kind, day:string, track:Track, title:string, detail:string, minutes:number, status:string, revision:number}
export type Study = {today:string, startedOn:string, entries:Entry[]}
export type DsaSession = {day:string,problems:string[],result?:Entry,attempt?:AttemptInput}
export type StudyChange = Entry | DsaSession | {result:Entry,attempt:AttemptInput}
export type Save = (entry:StudyChange) => Promise<boolean>
export function withEntry(study:Study,item:Entry):Study {
  return {...study,entries:[item,...study.entries.filter(x=>x.id!==item.id)]}
}
export function entry(kind:Kind, key:string, day:string, track:Track, title:string, fields:Partial<Entry>={}):Entry {
  return {id:kind+'-'+key,kind,day,track,title,minutes:0,status:'done',detail:'',revision:0,...fields}
}
export const iso = (day:string) => new Date(day+'T00:00:00Z')
export const shift = (day:string,n:number) => new Date(iso(day).getTime()+n*86400000).toISOString().slice(0,10)
export const difference = (a:string,b:string) => Math.round((+iso(a)- +iso(b))/86400000)
export const format = (day:string, opts:Intl.DateTimeFormatOptions={month:'short',day:'numeric'}) =>
  iso(day).toLocaleDateString('en-US',{...opts,timeZone:'UTC'})
export const dayName = (day:string) => format(day,{weekday:'short'})
export const monday = (day:string) => shift(day,-((iso(day).getUTCDay()+6)%7))
export const week = (study:Study) => Math.min(26,Math.max(1,Math.floor(difference(study.today,study.startedOn)/7)+1))
export const duration = (minutes:number) => [minutes>=60?Math.floor(minutes/60)+'h':'', minutes%60||!minutes?minutes%60+'m':''].filter(Boolean).join(' ')

const syllabus = [
  ['Arrays & hashing','DECLARE, BEGIN, END'],
  ['Two pointers','Variables and constants'],
  ['Sliding window','IF / ELSE'],
  ['Stacks & queues','Loops'],
  ['Binary search','Cursors'],
  ['Linked lists','Exception handling'],
  ['Recursion','SELECT INTO'],
  ['Trees','Records'],
  ['Binary search trees','Procedures'],
  ['Heaps','Functions'],
  ['Backtracking','Packages'],
  ['Tries','Triggers'],
  ['Graphs','Bulk operations'],
  ['Breadth-first search','Explicit cursors'],
  ['Depth-first search','Cursor parameters'],
  ['Shortest paths','Collections'],
  ['Union find','Dynamic SQL'],
  ['Greedy algorithms','Nested blocks'],
  ['Intervals','Savepoints'],
  ['1D dynamic programming','Parameter modes'],
  ['2D dynamic programming','Ref cursors'],
  ['Bit manipulation','FORALL'],
  ['Graph revision','Query tuning'],
  ['Timed DSA practice','Debugging'],
  ['Timed Java DSA','Practice assessment'],
  ['Final DSA revision','PL/SQL revision']
]
export const outline = (n:number) => syllabus[n-1]
export function clockTime(mins:number) {
  return (Math.floor(mins/60)%12||12)+':'+String(mins%60).padStart(2,'0')+(mins%1440<720?' AM':' PM')
}
export const done = (x?:Entry) => x?.status==='done'
export const sqlDays = (entries:Entry[]) => new Set(entries.filter(x=>x.track===SQL&&done(x)&&
  ['practice','task','topic','focus','syntax'].includes(x.kind)).map(x=>x.day))
export function streak(today:string,days:Set<string>) {
  let current = days.has(today)?today:shift(today,-1)
  let n = 0
  while (days.has(current)) { n++; current=shift(current,-1) }
  return n
}
export function progress(entries:Entry[],track:Track) {
  const titles = new Set(entries.filter(x=> x.track===track && (track===DSA ? x.kind==='dsa'&&x.status==='Solved' :
    (x.kind==='topic'||x.kind==='syntax'||x.kind==='practice') && done(x))).map(x=>track===DSA?problemKey(x.title):x.title.trim().toLowerCase()))
  return titles.size
}
// Focus time can be part of a planned block. For each day and subject, take the larger total.
export function activity(entries:Entry[]) {
  const groups = new Map<string,{day:string,track:Track,task:number,focus:number}>()
  for(const x of entries) {
    if(!tracks.includes(x.track)||!done(x)||(x.kind!=='task'&&x.kind!=='focus')) continue
    const key=x.day+x.track
    const row=groups.get(key)??{day:x.day,track:x.track,task:0,focus:0}
    row[x.kind]+=x.minutes
    groups.set(key,row)
  }
  const days:Record<string,number[]>={}
  for(const row of groups.values()){
    const values=days[row.day]??=[0,0]
    values[row.track===DSA?0:1]+=Math.max(row.task,row.focus)
  }
  return days
}
export const sum = (values:number[]=[]) => values.reduce((a,b)=>a+b,0)
export function reviews(study:Study) {
  const records = new Map(study.entries.filter(x=>tracks.includes(x.track)&&x.kind==='review').map(x=>[x.id,x]))
  const metrics=latestMetrics(study.entries)
  const prompts = [['binary','Binary search',DSA],['plsql-block','PL/SQL block structure',SQL]] as const
  for(const [key,title,track] of prompts) {
    if(!records.has('review-'+key)) records.set('review-'+key,entry('review',key,study.startedOn,track,title,{status:'1'}))
  }
  for(const x of study.entries) {
    if(x.kind==='dsa'&&x.status!=='Solved')records.delete('review-'+x.id)
    if (!tracks.includes(x.track)||!(x.kind==='dsa'&&x.status==='Solved'||x.kind==='topic'&&done(x)||x.kind==='bookmark'&&done(x))) continue
    const id='review-'+x.id
    const scheduled=records.get(id)
    const status=firstReviewInterval(metrics.get(x.id)?.confidence)
    records.set(id,scheduled && (x.kind!=='dsa'||scheduled.day>=x.day)
      ? {...scheduled,title:x.title,detail:x.detail,track:x.track}
      : entry('review',x.id,x.day,x.track,x.title,{status,detail:x.detail,revision:scheduled?.revision??0}))
  }
  return [...records.values()].filter(x=>
    !(x.id.startsWith('review-bookmark-')||x.id.startsWith('review-topic-a2z-'))||
    study.entries.some(b=>b.id===x.id.slice(7)&&done(b)))
    .map(x=>({item:x,due:shift(x.day,Number(x.status))})).sort((a,b)=>a.due.localeCompare(b.due))
}
export function afterReview(item:Entry,today:string,again=false):Entry {
  const intervals=['1','3','7','14','30']
  return {...item,day:today,status:again?'1':intervals[Math.min(4,intervals.indexOf(item.status)+1)]}
}
