import { aliases, problemKey } from '../../shared/dsa-key.js'
import { sheetTopics } from './a2zData.ts'
import { DSA, entry } from './study.ts'
import type { Study } from './study.ts'

export const officialSheet='https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet'
const alternate=new Map(aliases.map(([label,title])=>[problemKey(title),label]))

export const topics=sheetTopics.map(([topic,groups])=>({
  topic,
  items:groups.flatMap(([group,rows])=>rows.map(([id,title,level,path,lc,video,premium])=>{
    const lesson=path.startsWith('/')
    const key=problemKey(title)
    const alias=lesson?'':alternate.get(key)??''
    return {
      id,title,group,topic,lesson,level,key,alias,premium,
      search:[title,alias,topic,group,lc.replaceAll('-',' ')].join(' ').toLowerCase(),
      url:lesson?'https://takeuforward.org'+path:
        'https://takeuforward.org/practice/dsa/'+encodeURIComponent(path)+'?subject=strivers-a2z-dsa-sheet',
      leetcode:lc?'https://leetcode.com/problems/'+lc+'/':'',
      video:video?'https://www.youtube.com/watch?v='+video:'',
    }
  })),
}))
export type SheetItem=typeof topics[number]['items'][number]
export const sheetItems=topics.flatMap(section=>section.items)
export const practices=sheetItems.filter(item=>!item.lesson)
const byTitle=new Map(practices.map(item=>[item.key,item]))
export const sheetProblem=(title:string)=>byTitle.get(problemKey(title))

export function sourceSetting(study:Study){
  return study.entries.find(row=>row.id==='settings-dsa-source')??
    entry('settings','dsa-source',study.today,DSA,'Daily DSA source',{status:'saved',detail:'plan'})
}
export const followsSheet=(study:Study)=>sourceSetting(study).detail==='a2z'

// A lesson can appear in two topics. Both reference the same saved completion.
export function lessonRecord(study:Study,item:SheetItem){
  const id='a2z-'+item.id
  return study.entries.find(row=>row.id==='topic-'+id)??
    entry('topic',id,study.today,DSA,item.title,{status:'open'})
}

export function sheetStatus(study:Study){
  const log=new Map(study.entries.filter(x=>x.kind==='dsa').map(x=>[problemKey(x.title),x]))
  const status=(item:SheetItem)=>item.lesson
    ?lessonRecord(study,item).status==='done'?'Completed':'Not started'
    :log.get(item.key)?.status??'Not started'
  const complete=(item:SheetItem)=>['Solved','Completed'].includes(status(item))
  const solved=practices.filter(complete).length
  const read=sheetItems.filter(item=>item.lesson&&complete(item)).length
  return {status,complete,solved,read}
}
