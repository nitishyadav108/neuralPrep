import { useState } from 'react'
import type { FormEvent } from 'react'
import { Star } from 'lucide-react'
import { Modal, type Props } from './ui'
import { results, type Entry } from '../study'
import { problemKey } from '../dsa'
import { attemptHistory, type AttemptInput, type Metrics } from '../attempts'
import { complexities, emptyMetrics } from '../../../shared/attempt.js'

const fence='\n\n```java\n'
export function splitDetail(detail:string) {
  const i=detail.lastIndexOf(fence)
  if(i<0||!detail.endsWith('\n```'))return {notes:detail,code:''}
  return {notes:detail.slice(0,i),code:detail.slice(i+fence.length,-4)}
}

type EditorProps=Props & {initial:Entry, fixed?:boolean, retry?:boolean, problems?:string[], close:()=>void}

export function ProblemEditor({study,save,busy,initial,fixed,retry,problems,close}:EditorProps){
  const [history]=useState(()=>initial.revision?attemptHistory(study,initial):[])
  const [draft,setDraft]=useState(()=>retry?{...initial,day:study.today,status:'Attempted',detail:''}:initial)
  const [notes,setNotes]=useState(()=>splitDetail(draft.detail).notes)
  const [code,setCode]=useState(()=>splitDetail(draft.detail).code)
  const [metrics,setMetrics]=useState<Metrics>(()=>{
    const last=history.at(-1)
    if(retry||!last)return emptyMetrics
    const {minutes,confidence,complexity,mistake}=last
    return {minutes,confidence,complexity,mistake}
  })
  const minDate=problems?study.today:retry?initial.day:history.at(-2)?.day??'2000-01-01'
  const [issue,setIssue]=useState('')
  const detail=code?notes+fence+code+'\n```':notes
  async function submit(e:FormEvent){
    e.preventDefault()
    if(!draft.title.trim())return setIssue('Enter a title.')
    if(study.entries.some(x=>x.kind==='dsa'&&problemKey(x.title)===problemKey(draft.title)&&x.id!==draft.id))
      return setIssue('Already logged. Edit the original problem to update it.')
    const result={...draft,detail}
    const attempt:AttemptInput={mode:retry||!initial.revision?'new':'edit',...metrics}
    if(await save(problems?{day:study.today,problems,result,attempt}:{result,attempt}))close()
    else setIssue('Could not confirm the save. Check the latest entry in your log before trying again.')
  }
  return <Modal title={retry?'Log attempt':fixed?(initial.revision?'Edit latest attempt':'Log result'):(draft.revision?'Edit ':'Add ')+'problem'} close={close}>
    <form className="stack result-form" onSubmit={submit}>
      {fixed?<h3>{draft.title}</h3>:<label>Title<input required autoFocus maxLength={160} value={draft.title}
        placeholder="Two Sum" onChange={e=>setDraft({...draft,title:e.target.value})}/></label>}
      {initial.revision>0&&<small>{retry?'Previous notes and code will stay in your history and solutions.':'Editing the latest attempt. Use Insights to log another try.'}</small>}
      <div className="attempt-fields">
        <label>Status<select autoFocus={fixed} value={draft.status} onChange={e=>setDraft({...draft,status:e.target.value})}>
          {results.map(x=><option key={x}>{x}</option>)}</select></label>
        <label>Date<input type="date" required readOnly={!!problems} min={minDate} max={study.today} value={draft.day} onChange={e=>setDraft({...draft,day:e.target.value})}/></label>
        <label>Time spent (min)<input type="number" inputMode="numeric" min={1} max={720} placeholder="Optional"
          value={metrics.minutes??''} onChange={e=>setMetrics({...metrics,minutes:e.target.value?Number(e.target.value):null})}/></label>
        <label>Time complexity<select value={metrics.complexity} onChange={e=>setMetrics({...metrics,complexity:e.target.value})}>
          <option value="">Not recorded</option>{complexities.map(value=><option key={value}>{value}</option>)}</select></label>
      </div>
      <div className="confidence" role="group" aria-label="Confidence">
        <span>Confidence</span>
        {[1,2,3,4,5].map(rating=><button key={rating} className="plain" type="button"
          aria-label={'Confidence '+rating+' of 5'} aria-pressed={metrics.confidence===rating}
          onClick={()=>setMetrics({...metrics,confidence:metrics.confidence===rating?null:rating})}>
          <Star size={21} fill={(metrics.confidence??0)>=rating?'currentColor':'none'}/></button>)}
        <small>{metrics.confidence?metrics.confidence+'/5':'Optional'}</small>
      </div>
      <small>Problem times help compare attempts. Study hours still come from sessions and the timer.</small>
      <label>Mistake to remember<input maxLength={500} placeholder="e.g. Used the same index twice" value={metrics.mistake}
        onChange={e=>setMetrics({...metrics,mistake:e.target.value})}/></label>
      <div className="problem-notes"><label htmlFor="dsa-notes">Notes</label>
        <textarea id="dsa-notes" maxLength={4000} placeholder="Approach, complexity and edge cases" value={notes} onChange={e=>setNotes(e.target.value)}/>
      </div>
      <details open={!!splitDetail(draft.detail).code}><summary>Java solution</summary>
        <textarea aria-label="Java solution" spellCheck={false} maxLength={4000} placeholder="Paste Java code for your own review" value={code} onChange={e=>setCode(e.target.value)}/>
      </details>
      <div className="attempt-submit">
        <small className={detail.length>4000?'error':''}>{detail.length} / 4000 characters including code formatting</small>
        {issue&&<p role="alert">{issue}</p>}
        <button className="primary" disabled={busy||detail.length>4000}>{retry?'Save attempt':'Save problem'}</button>
      </div>
    </form>
  </Modal>
}
