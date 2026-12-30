import { plan } from '../planner'
import { WeekPreview } from '../components/PlannerControls'
import { useState } from 'react'
import { Clock3, Code2, Database, ArrowUpRight, ArrowRight } from 'lucide-react'
import { activity, completion, dayName, done, DSA, SQL, duration, format, monday, progress, reviews, shift, sqlDays, streak, sum, week } from '../study'
import { SubjectArt } from '../components/SubjectArt'
import { followsSheet, practices, sheetStatus } from '../sheet'
import { Toggle } from '../components/ui'
import type { Props } from '../components/ui'

export function Dashboard({study,save,busy}:Props){
  const {today,entries}=study
  const [range,setRange]=useState(26)
  const days=activity(entries)
  const tasks=plan(study).map(b=>b.record)
  const complete=tasks.filter(done).length
  const sheet=followsSheet(study)
  const solved=sheet?sheetStatus(study).solved:progress(entries,DSA)
  const goal=sheet?practices.length:230
  const practiceDays=sqlDays(entries)
  const run=streak(today,practiceDays)
  const weekDays=Array.from({length:7},(_,i)=>shift(monday(today),i))
  const weekTotal=sum(weekDays.map(day=>sum(days[day])))
  const scale=Math.max(1,Math.ceil(Math.max(...weekDays.map(day=>sum(days[day])))/60))
  const upcoming=reviews(study).filter(x=>x.due<=shift(today,7)).slice(0,3)
  const hour=Number(new Intl.DateTimeFormat('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:'Asia/Kolkata'}).format(new Date()))
  const totalTime=sum(Object.values(days).map(sum))
  const date=format(today,{weekday:'long',month:'long',day:'numeric'})
  return <>
    <header className="top welcome"><div><h1>Good {hour<12?'morning':hour<17?'afternoon':'evening'}, Nitish.</h1><p>{date} · Week {week(study)} of 26</p></div><WeekPreview study={study}/></header>
    <div className="subjects">
      <section className="card subject java">
        <SubjectArt java/>
        <h2><Code2/>Java DSA</h2>
        <a className="subject-stat" href={sheet?'#sheets':'#dsa'}><strong>{solved} / {goal}</strong> {sheet?'A2Z':'solved'} · {completion(solved,goal)}%</a>
        <a className="practice-action" href="#today/dsa">Practice DSA <ArrowRight/></a>
      </section>
      <section className="card subject oracle">
        <SubjectArt java={false}/>
        <h2><Database/>PL/SQL</h2>
        <a className="subject-stat" href="#topics"><strong>{run}-day</strong> streak · {progress(entries,SQL)} / 30 topics</a>
        <a className="practice-action" href="#today/plsql">Practice PL/SQL <ArrowRight/></a>
      </section>
    </div>
    <div className="dashboard">
      <section className="card today-card">
        <header><a href="#today"><h2>Today’s plan</h2></a><small>{complete} / {tasks.length} tasks</small></header>
        <progress aria-label="Daily tasks completed" value={complete} max={tasks.length}/>
        {tasks.map(x=><div key={x.id} className="tick">
          <Toggle label={x.title} checked={done(x)} disabled={busy} onChange={()=>void save({...x,status:done(x)?'open':'done'})}/>
          <a href={x.track===DSA?'#today/dsa':'#today/plsql'}><small>{x.track}</small><span>{x.title}</span></a>
          <small>{duration(x.minutes)}</small>
        </div>)}
      </section>
      <section className="card chart"><header><h2>Study time</h2><div className="legend"><span>Java DSA</span><span>PL/SQL</span></div></header>
        <small>{duration(weekTotal)} this week · {duration(totalTime)} all time</small>
        <div className="plot" role="img" aria-label={'Weekly study time '+duration(weekTotal)}>
          {Array.from({length:5},(_,i)=><div key={i} className="axis" style={{bottom:i*25+'%'}}><span>{duration(scale*i*15)}</span></div>)}
          {weekDays.map(day=>{
            const values=days[day]??[0,0]
            const total=sum(values)
            return <div key={day} className={'column '+(day===today?'current':'')} title={format(day)+' · '+duration(total)}>
              <strong style={{bottom:100*total/(scale*60)+'%'}}>{total?duration(total):''}</strong>
              {values.map((minutes,j)=><div key={j} style={{height:100*minutes/(scale*60)+'%'}}/>)}
              <span>{dayName(day)}</span>
            </div>
          })}
          {!weekTotal&&<div className="chart-empty"><Clock3/><b>Your week starts here</b><a href="#today">Start a focus session <ArrowUpRight size={16}/></a></div>}
        </div>
      </section>
      <section className="card heat"><header><h2>Daily activity</h2><select aria-label="Activity range" value={range} onChange={e=>setRange(+e.target.value)}>
        {[8,13,26].map(n=><option key={n} value={n}>Last {n} weeks</option>)}</select></header>
        <div className="heatmap" style={{gridTemplateColumns:'auto repeat('+range+',1fr)'}}>
          {weekDays.map((weekday,i)=><div className="heatrow" key={i}><span>{dayName(weekday)}</span>
            {Array.from({length:range},(_,j)=>{
              const day=shift(weekday,(j-range+1)*7)
              const mins=sum(days[day])
              return <i key={day} title={format(day)+' · '+duration(mins)} data-level={day>today?'future':mins>=180?3:mins>=60?2:mins?1:0}/>
            })}</div>)}
        </div>
        <footer>Less {[0,1,2,3].map(i=><i data-level={i} key={i}/>)} More</footer>
      </section>
      <section className="card upcoming"><header><h2>Upcoming reviews</h2><small>Next 7 days</small></header>
        {upcoming.map(({item:x,due})=>{
          const Icon=x.track===DSA?Code2:Database
          return <a className="row" key={x.id} href="#topics"><span className={'iconbox '+(x.track===DSA?'java':'oracle')}><Icon/></span><div className="grow"><h3>{x.title}</h3><small>{x.track}</small></div>
            <span className="badge">{due===today?'Today':due<today?'Due':dayName(due)}</span></a>
        })}
        {!upcoming.length&&<p>No reviews due this week. <a href="#topics">View topics</a></p>}
      </section>
    </div>
  </>
}
