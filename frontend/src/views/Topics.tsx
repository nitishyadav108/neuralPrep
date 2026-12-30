import {useState} from 'react'
import {ChevronLeft,ChevronRight,Flame,Check,Plus} from 'lucide-react'
import {completion,goals,progress,SQL,tracks,entry,streak,sqlDays,done,iso,shift,format,afterReview,reviews,week,outline,DSA} from '../study'
import {rememberExercise} from '../browserState'
import type {Entry,Track} from '../study'
import {Modal,Toggle} from '../components/ui'
import type {Props} from '../components/ui'
import {dsaWeeks,plsqlLabs} from '../curriculum'
import {followsSheet,practices,sheetStatus} from '../sheet'

function Calendar({study,days}:{study:Props['study'],days:Set<string>}){
  const [month,setMonth]=useState(study.today.slice(0,7)+'-01')
  function move(n:number){
    const d=iso(month)
    d.setUTCMonth(d.getUTCMonth()+n)
    return d.toISOString().slice(0,10)
  }
  const start=iso(month).getUTCDay()
  const count=Math.ceil((start+iso(shift(move(1),-1)).getUTCDate())/7)*7
  return <div className="calendar"><header><h3>{format(month,{month:'long',year:'numeric'})}</h3>
    <div className="actions"><button aria-label="Previous month" onClick={()=>setMonth(move(-1))}><ChevronLeft size={17}/></button>
      <button aria-label="Next month" onClick={()=>setMonth(move(1))}><ChevronRight size={17}/></button></div></header>
    <div className="dates">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=><b key={x}>{x}</b>)}
      {Array.from({length:count},(_,i)=>{
        const date=shift(month,i-start)
        return <span key={i} className={(date===study.today?'current ':'')+(days.has(date)?'practiced':date.slice(0,7)!==month.slice(0,7)?'outside':'')} aria-label={date+(days.has(date)?' practiced':'')}>{iso(date).getUTCDate()}{days.has(date)&&<Check size={13}/>}</span>
      })}</div></div>
}
export function Topics(props:Props){
  const {study,save,busy}=props
  const {today,entries}=study
  const [track,setTrack]=useState<Track>()
  const [name,setName]=useState('')
  const [review,setReview]=useState<Entry>()
  const [issue,setIssue]=useState('')
  const [all,setAll]=useState(false)
  const [roadmap,setRoadmap]=useState(false)
  const days=sqlDays(entries),run=streak(today,days)
  const syntax=['Variables','IF / ELSE','Loops','Cursors']
  const queue=reviews(study)
  const close=()=>{setTrack(undefined);setName('');setReview(undefined);setIssue('');setRoadmap(false)}
  return <>
    <header className="top"><h1>Learning progress</h1><button onClick={()=>setRoadmap(true)}>Week {week(study)} of 26 <ChevronRight size={18}/></button></header>
    <div className="topics">
      <div className="side"><section className="card tracks">
        <div className="track"><b>Track</b><b>Completed</b><b>Progress</b></div>
        {tracks.map(t=>{
          const useSheet=t===DSA&&followsSheet(study)
          const count=useSheet?sheetStatus(study).solved:progress(entries,t)
          const goal=useSheet?practices.length:goals[t]
          const percent=completion(count,goal)
          return <button key={t} className="track" onClick={()=>{if(t===DSA)location.hash=useSheet?'sheets':'dsa';else setTrack(t)}}>
            <span>{t}</span><span>{count} / {goal}</span>
            <div><progress aria-label={t} value={percent} max="100"/>{percent}%</div>
          </button>
        })}</section>
        <section className="card review"><header><h2>Next reviews</h2>{queue.length>3&&<button onClick={()=>setAll(!all)}>{all?'Show less':'View all'}</button>}</header>
          <p>Recall each idea, then decide when to revisit it.</p>
          {queue.slice(0,all?queue.length:3).map(({item:x,due})=><div key={x.id} className="row">
            <div className="grow"><h3>{x.title}</h3><small>{x.track}</small></div>
            <span className="badge purple">{due===today?'Today':due<today?'Overdue':format(due)}</span>
            <button disabled={busy} className="outline" onClick={()=>setReview(x)}>Review</button></div>)}
        </section>
      </div>
      <section className="card daily">
        <h2>PL/SQL daily practice</h2><p>Practice a block, log a session or check off syntax to build your streak.</p>
        <a href="#tutor" className="streak" onClick={()=>rememberExercise(0)}><Flame size={38}/><div><strong>{run} day streak</strong><span>{days.has(today)?'Practiced today · Keep it up!':'Start PL/SQL practice'}</span></div></a>
        <Calendar study={study} days={days}/>
        <h2>Syntax checklist</h2><p>Core PL/SQL syntax to practice this week.</p>
        {syntax.map((title,i)=>{
          const key=String(i)
          const item=entries.find(x=>x.id==='syntax-'+key)??entry('syntax',key,today,SQL,title,{status:'open'})
          return <div className="tick" key={title}><Toggle label={title} checked={done(item)} disabled={busy} onChange={()=>void save({...item,day:today,status:done(item)?'open':'done'})}/>{title}</div>
        })}
      </section>
    </div>
    {track&&<Modal title={track} close={close}><p>Record a topic you can explain from memory. It will be scheduled for review.</p>
      <form className="stack" onSubmit={async e=>{
        e.preventDefault()
        if(!name.trim())return
        if(entries.some(x=>x.track===track&&x.title.toLowerCase()===name.trim().toLowerCase()&&done(x)))return setIssue('Already completed.')
        if(await save(entry('topic',crypto.randomUUID(),today,track,name.trim())))close()
        else setIssue('Could not save this topic. Please retry.')
      }}><label>Completed topic<input autoFocus required maxLength={160} value={name} onChange={e=>setName(e.target.value)}/></label>
      {issue&&<p role="alert">{issue}</p>}<button disabled={busy} className="primary"><Plus/>Add topic</button></form>
      {entries.filter(x=>x.track===track&&['topic','syntax','practice'].includes(x.kind)&&done(x)).map(x=><div className="row" key={x.id}>{x.title}<small>{format(x.day)}</small></div>)}
    </Modal>}
    {review&&<Modal title={review.title} close={close}>
      <p>{review.detail||'Explain '+review.title+' in your own words. Give one example and one common mistake.'}</p>
      <p>{review.track} · {review.revision?'Last reviewed '+format(review.day):'First review'}</p>
      <div className="actions">{[true,false].map(again=>{
        const next=afterReview(review,today,again)
        return <button key={next.status+again} className={again?'':'primary'} disabled={busy} onClick={async()=>{if(await save(next))close();else setIssue('Unable to save. Please retry.')}}>{again?'Again tomorrow':'Got it · '+next.status+' days'}</button>
      })}</div>{issue&&<p role="alert">{issue}</p>}</Modal>}
    {roadmap&&<Modal title="26-week plan" close={close}><div className="week-list">
      {dsaWeeks.map((problems,i)=>{
        const n=i+1
        const start=shift(study.startedOn,i*7)
        const [dsa,sql]=outline(n)
        return <details key={n} open={n===week(study)}>
          <summary><b className={n===week(study)?'mint':''}>Week {n} · {dsa}</b><ChevronRight size={17}/></summary>
          <small>{format(start)} – {format(shift(start,6))}</small>
          <p><b>PL/SQL · {sql}</b></p><p>{plsqlLabs[i]}</p>
          <b>Java DSA</b><ul>{problems.map(name=><li key={name}>{name}</li>)}</ul>
        </details>
      })}
    </div></Modal>}
  </>
}
