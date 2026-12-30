import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { dailyQuestions, problemLog, recordResult, suggestions } from '../dsa'
import { ProblemPicker } from './ProblemPicker'
import { InsightsButton } from './ProblemIntelligence'
import { Resources } from './Resources'
import { sheetProblem } from '../sheet'
import type { Props } from './ui'

export function DsaPractice({study,save,busy,problems,completed}:Props&{problems:string[],completed:boolean}) {
  const [message,setMessage]=useState('')
  const [choosing,setChoosing]=useState(false)
  const rows=problems.map(title=>({title,log:problemLog(study,title)}))
  const solved=rows.filter(x=>x.log?.status==='Solved'&&x.log.day===study.today).length
  const next=suggestions(study,problems)[0]
  const day=study.today

  async function mark(title:string,status:string) {
    setMessage('Saving result…')
    const ok=await save({day,problems,result:recordResult(study,title,status)})
    setMessage(ok?title+' · '+status:'Could not confirm the result. Check the saved plan.')
  }

  async function saveList(titles:string[]) {
    setMessage('Saving questions…')
    const ok=await save({day,problems:titles})
    setMessage(ok?'Today’s list saved.':'Could not confirm the selection. Check the saved plan.')
    return ok
  }

  return <div className="dsa-practice">
    {problems.length>0&&<div className="dsa-count">{solved} of {problems.length} solved</div>}
    {problems.length>0&&<ol>{rows.map(({title,log})=>
      <li key={title}>
        <span>{title}</span>
        <Resources item={sheetProblem(title)}/>
        {log&&log.day!==day&&<small>Last result · {log.status}</small>}
        <div className="dsa-actions" role="group" aria-label={title}>
          {['Solved','Attempted','Revisit'].map(status=>{
            const active=log?.day===day&&log.status===status
            return <button key={status} aria-pressed={active} disabled={busy}
              onClick={()=>{if(!active)void mark(title,status)}}>{status}</button>
          })}
          <InsightsButton study={study} busy={busy} save={save} title={title} problems={problems}/>
        </div>
      </li>
    )}</ol>}
    <div className="problem-tools">
      {next?<button className="plain add-problem" disabled={busy} onClick={()=>void saveList([...problems,next.title])} title={'Next · '+next.title}>
        <Plus size={17}/>Add another problem
      </button>:<small>All suggested problems are solved or on this list.</small>}
      <button className="plain add-problem choose-problem" disabled={busy} onClick={()=>setChoosing(true)}>
        <Search size={16}/>Choose a problem
      </button>
      <a href="#sheets">Striver’s A2Z</a>
    </div>
    <div role="status" className="dsa-feedback">{message}</div>
    {choosing&&<ProblemPicker key={JSON.stringify(problems)} study={study} busy={busy} problems={problems}
      fixed={completed||dailyQuestions(study).length>0} close={()=>setChoosing(false)} submit={saveList}/>}
  </div>
}
