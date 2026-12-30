import { plan, schedule } from '../planner'
import { PlannerControls } from '../components/PlannerControls'
import { DsaPractice } from '../components/DsaPractice'
import { useEffect,useState } from 'react'
import { Clock3,Code2,Pause,Pencil,Play,RotateCcw,Timer } from 'lucide-react'
import { clockTime,done,DSA,duration,entry,SQL,sum,tracks,withEntry } from '../study'
import type { Entry,Track } from '../study'
import { exercises } from '../practice'
import { Code,ExerciseSelect } from '../components/Exercise'
import type { Props } from '../components/ui'
import { Ring,Toggle } from '../components/ui'
import { durations, readExercise, readLocal, readTimer, rememberExercise, timerKey, writeLocal, type TimerState } from '../browserState'

const initial=(minutes=15,track:Track=SQL):TimerState=>({minutes,remaining:minutes*60,end:0,track,key:crypto.randomUUID(),started:false})
function Focus({study,save,busy}:Props){
  const [timer,updateTimer]=useState(()=>{
    const saved=readTimer()
    const track=selectedSubject()
    if(!track || saved&&(saved.started||saved.end||saved.remaining!==saved.minutes*60))return saved??initial()
    return initial(saved?.minutes??30,track)
  })
  const [persistent,setPersistent]=useState(true)
  const [now,setNow]=useState(Date.now)
  const [saved,setSaved]=useState(false)
  function setTimer(next:TimerState){
    updateTimer(next)
    setPersistent(writeLocal(timerKey,JSON.stringify(next)))
  }
  useEffect(()=>{
    if(!timer.end)return
    const id=setInterval(()=>setNow(Date.now()),250)
    return ()=>clearInterval(id)
  },[timer.end])
  const remaining=timer.end?Math.max(0,Math.ceil((timer.end-now)/1000)):timer.remaining
  const stamp=[Math.floor(remaining/60),remaining%60].map(n=>String(n).padStart(2,'0')).join(':')
  const started=timer.started||!!timer.end||timer.remaining!==timer.minutes*60
  async function press(){
    setSaved(false)
    if(!remaining){
      if(study.entries.some(x=>x.id==='focus-'+timer.key)||await save(entry('focus',timer.key,study.today,timer.track,'Focus session',{minutes:timer.minutes}))){
        setTimer(initial(timer.minutes,timer.track));setSaved(true)
      }
    } else {
      const time=Date.now()
      setNow(time)
      setTimer({...timer,started:true,end:timer.end?0:time+remaining*1000,remaining})
    }
  }
  return <section className="card focus">
    <header><h3><Timer/>Focus timer</h3><div className="actions">
      <select disabled={started} aria-label="Focus duration" value={timer.minutes} onChange={e=>setTimer(initial(+e.target.value,timer.track))}>{durations.map(n=><option key={n} value={n}>{n} min</option>)}</select>
      <button title="Reset timer" aria-label="Reset timer" className="plain" onClick={()=>{setTimer(initial(timer.minutes,timer.track));setSaved(false)}}><RotateCcw size={18}/></button></div></header>
    <Ring value={100*remaining/(timer.minutes*60)}><strong role="timer">{stamp}</strong></Ring>
    <select aria-label="Focus track" disabled={started} value={timer.track} onChange={e=>setTimer(initial(timer.minutes,e.target.value as Track))}>{tracks.map(t=><option key={t}>{t}</option>)}</select>
    <button className="primary" disabled={busy} onClick={press}>{timer.end&&remaining>0?<Pause/>:<Play/>}{!remaining?'Log session':timer.end?'Pause':started?'Resume':'Start practice'}</button>
    {saved&&<small role="status">Session logged</small>}
    {!persistent&&<small role="status">This browser couldn’t save the timer. Keep this page open.</small>}
  </section>
}
function selectedSubject(){
  return location.hash==='#today/dsa'?DSA:location.hash==='#today/plsql'?SQL:undefined
}
export function Today(props:Props){
  return <Day key={props.study.today} {...props}/>
}
function Day(props:Props){
  const {study,save,busy}=props
  const {today,entries}=study
  const [pending,setPending]=useState<Entry>()
  const [confirmed,setConfirmed]=useState<string>()
  const view=pending?withEntry(study,pending):study
  const {row,type,automatic,budget,start:dayStart}=schedule(view)
  const blocks=plan(view)
  const dayName=type==='off'?'Off day':'Workday'
  async function chooseDay(status:string){
    if(busy||pending)return
    const next={...row,status:status===automatic?'auto':status}
    setPending(next)
    setConfirmed(undefined)
    try {
      if(await save(next))setConfirmed(next.status)
    } finally {setPending(undefined)}
  }
  const allocated=sum(blocks.map(b=>b.record.minutes))
  const note=entries.find(x=>x.id==='note-'+today)??entry('note',today,today,SQL,'Session note',{status:'saved'})
  const [text,setText]=useState(()=>readLocal(note.id)??note.detail)
  const [draftStored,setDraftStored]=useState(true)
  const [index,setIndex]=useState(()=>{
    const chosen=selectedSubject()
    return chosen?exercises.findIndex(ex=>ex.track===chosen):readExercise()
  })
  useEffect(()=>{
    const chosen=selectedSubject()
    if(!chosen)return
    rememberExercise(exercises.findIndex(ex=>ex.track===chosen))
    const block=document.getElementById(chosen===DSA?'dsa-session':'plsql-session')
    block?.focus({preventScroll:true})
    if(block&&block.getBoundingClientRect().bottom>window.innerHeight)block.scrollIntoView({block:'start'})
  },[])
  const active=exercises[index]
  return <>
    <header className="top"><h1>{dayStart>=1080?'Tonight’s plan':'Today’s plan'}</h1>
      <PlannerControls {...props} study={view}/></header>
    <div className="schedule"><div className="segment" aria-busy={!!pending}>{['work','off'].map((status,i)=><button key={status} disabled={busy} aria-pressed={type===status}
      onClick={()=>{if(type!==status)void chooseDay(status)}}>{i?'Off day':'Workday'}</button>)}</div>
      <b><Clock3/>{duration(budget)} study</b>
      {row.status!=='auto'&&<button className="plain follow-plan" disabled={busy} onClick={()=>void chooseDay('auto')}>Follow schedule</button>}
      <small role="status" className="mint">{pending?'Saving '+dayName+'… Preview only.':
        confirmed===row.status?(row.status==='auto'?'Following your weekly schedule.':dayName+' saved for today.') : ''}</small>
    </div>
    {allocated!==budget&&<p role="status">{duration(allocated)} allocated. Completed blocks keep their original minutes.</p>}
    <div className="today-grid">
      <section className="card timeline">{blocks.map(({record:x,start,label,items,reason,questions})=>
        <div key={x.id} className={'block '+(x.track===DSA?'java':'oracle')} id={x.track===DSA?'dsa-session':'plsql-session'} tabIndex={-1} aria-label={x.track}>
          <Toggle checked={done(x)} label={x.title} disabled={busy} onChange={()=>void save({...x,status:done(x)?'open':'done'})}/>
          <div><b>{clockTime(start).slice(-2)===clockTime(start+x.minutes).slice(-2)?clockTime(start).slice(0,-3):clockTime(start)} – {clockTime(start+x.minutes)}</b><small>({duration(x.minutes)})</small></div>
          <div><span className="pill">{reason}</span><h3>{label}</h3>
            {!questions&&<ul>{items.map((t,i)=><li key={i}>{t}</li>)}</ul>}
            {label===DSA&&<DsaPractice {...props} study={view} problems={questions??[]} completed={done(x)}/>}
            {label===SQL&&<a href="#tutor" onClick={()=>rememberExercise(0)}>Open PL/SQL tutor</a>}
          </div>
        </div>)}</section>
      <div className="side"><Focus {...props}/>
        <section className="card editor"><header><a href="#tutor"><Code2/>{active.label}</a><ExerciseSelect index={index} setIndex={i=>{setIndex(i);rememberExercise(i)}}/></header>
          <Code source={active.example}/></section>
      </div>
    </div>
    <form className="input note" onSubmit={async e=>{e.preventDefault();if(await save({...note,detail:text}))writeLocal(note.id,null)}}>
      <Pencil/><input aria-label="Session note" maxLength={4000} value={text} onChange={e=>{setText(e.target.value);setDraftStored(writeLocal(note.id,e.target.value))}} placeholder="Add session note (e.g., what to focus, doubts, links, etc.)"/>
      {text!==note.detail?<button className="primary" disabled={busy}>Save note</button>:text?<small>Saved</small>:null}
    </form>
    {!draftStored&&text!==note.detail&&<small role="status">This browser couldn’t keep a draft. Save the note before leaving.</small>}
  </>
}
