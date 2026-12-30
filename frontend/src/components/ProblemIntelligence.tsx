import { useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, ChartNoAxesCombined, Plus, Star } from 'lucide-react'
import { dailyQuestions, problemKey, recordResult } from '../dsa'
import { problemIntelligence, reviewLabel } from '../intelligence'
import { plan } from '../planner'
import { done, DSA, format } from '../study'
import { ProblemEditor, splitDetail } from './ProblemEditor'
import { ProblemPicker } from './ProblemPicker'
import { Resources } from './Resources'
import { Modal, type Props } from './ui'
import type { Attempt } from '../attempts'
import '../intelligence.css'

const tabs=['History','My solutions','Mistakes'] as const
const dateLabel=(day:string)=>format(day,{day:'numeric',month:'short',year:'numeric'})
const time=(minutes?:number|null)=>minutes?minutes+' min':'—'

function Timeline({history}:{history:Attempt[]}) {
  const [tab,setTab]=useState<typeof tabs[number]>('History')
  const rows=history.map((x,i)=>({...x,number:i+1,...splitDetail(x.detail)})).reverse()
    .filter(x=>tab==='History'||(tab==='Mistakes'?x.mistake:x.code))
  return <div className="attempt-timeline">
    <div className="insight-tabs" role="group" aria-label="Attempt details">
      {tabs.map(label=><button key={label} aria-pressed={tab===label} onClick={()=>setTab(label)}>{label}</button>)}
    </div>
    <div aria-live="polite">
      {!rows.length&&<p className="insight-empty">{tab==='History'?'Log a result to start tracking this problem.':
        tab==='My solutions'?'Save Java code with an attempt to compare solutions here.':'No mistakes recorded for this problem.'}</p>}
      {rows.map(row=><article className="attempt-row" key={row.id}>
        <header><b>#{row.number} · {row.status}</b><small>{dateLabel(row.day)}</small></header>
        {tab==='History'&&<>
          <small>{[row.minutes&&time(row.minutes),row.complexity,row.confidence&&row.confidence+'/5 confidence']
            .filter(Boolean).join(' · ')||'No measurements recorded'}</small>
          {row.notes&&<p>{row.notes}</p>}
        </>}
        {tab!=='My solutions'&&row.mistake&&<p className="mistake"><strong>Mistake</strong> · {row.mistake}</p>}
        {tab==='My solutions'&&<div className="saved-code">
          {row.complexity&&<small>{row.complexity}</small>}<pre>{row.code}</pre>
        </div>}
      </article>)}
    </div>
  </div>
}

type InsightProps=Props & {title:string,problems?:string[]}

function IntelligenceDialog({title,problems,close,...props}:InsightProps & {close:()=>void}) {
  const {study,save,busy}=props
  const [view,setView]=useState<'summary'|'retry'|'edit'|'pick'>('summary')
  const {result,sheet,topic,history,latest,first,best,saved,due}=problemIntelligence(study,title)
  const session=plan(study).find(block=>block.track===DSA)
  const queued=dailyQuestions(study)
  const assigned=queued.length?queued:session?.questions??[]
  const included=assigned.some(name=>problemKey(name)===problemKey(title))
  const back=()=>setView('summary')
  if(view==='retry'||view==='edit')return <ProblemEditor {...props} fixed
    initial={result??recordResult(study,title,'Attempted')} retry={!!result&&view==='retry'}
    problems={view==='retry'?problems:undefined} close={back}/>
  if(view==='pick')return <ProblemPicker study={study} busy={busy} problems={assigned} extra={title}
    fixed={!!queued.length||done(session?.record)} close={back} submit={titles=>save({day:study.today,problems:titles})}/>

  return <Modal title="Problem intelligence" close={close}>
    <div className="intelligence">
      <div className="insight-title">
        <div className="grow"><h3>{result?.title??title}</h3><small>{topic}{sheet&&' · A2Z '+sheet.level}</small></div>
        <span className="pill">{result?.status??'Not started'}</span>
      </div>
      <Resources item={sheet}/>
      <dl className="insight-grid">
        <div><dt>Attempts</dt><dd>{history.length}</dd></div>
        <div><dt>First attempt</dt><dd>{time(first?.minutes)}</dd></div>
        <div><dt>Latest attempt</dt><dd>{time(latest?.minutes)}</dd></div>
        <div><dt title="Best time complexity among solved attempts">Best complexity</dt><dd>{best??'—'}</dd></div>
        <div><dt>Confidence</dt><dd>{latest?.confidence?<><Star size={17} aria-hidden="true" fill="currentColor"/>{latest.confidence}/5</>:'—'}</dd></div>
        <div><dt>Next revision</dt><dd>{due?reviewLabel(study.today,due):result?'Retry today':'—'}</dd>
          {due&&<small>{dateLabel(due)}</small>}</div>
      </dl>
      {saved!=null&&<p className="time-change">{saved===0?'Same time as your first attempt.':
        Math.abs(saved)+' min '+(saved>0?'faster':'slower')+' than your first attempt.'}</p>}
      <div className="insight-actions">
        <button className="primary" disabled={busy} onClick={()=>setView('retry')}><Plus size={17}/>Log attempt</button>
        {result&&<button disabled={busy} onClick={()=>setView('edit')}>Edit latest</button>}
        {included?<a className="mint" href="#today/dsa" onClick={close}>Practice today <ArrowRight size={16}/></a>:
          session&&<button className="plain mint" disabled={busy} onClick={()=>setView('pick')}>Add to Today</button>}
      </div>
      <Timeline history={history}/>
    </div>
  </Modal>
}

export function InsightsButton({recommendation,...props}:InsightProps & {recommendation?:boolean}) {
  const [opened,setOpened]=useState<string>()
  return <>
    <button className="plain insight-trigger" aria-haspopup="dialog"
      aria-label={recommendation?'View recommendation':'Problem intelligence for '+props.title}
      onClick={()=>setOpened(props.title)}>
      <ChartNoAxesCombined size={17}/>{recommendation?'View insights':'Insights'}
    </button>
    {opened&&createPortal(<IntelligenceDialog {...props} title={opened} close={()=>setOpened(undefined)}/>,document.body)}
  </>
}
