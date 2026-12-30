import { useState } from 'react'
import type { FormEvent } from 'react'
import { CalendarDays, ChevronDown, SlidersHorizontal } from 'lucide-react'
import { defaults, plan, preferences, preview, schedule, settingRecord, validWindow } from '../planner'
import type { Settings } from '../planner'
import { DSA, clockTime, dayName, duration, entry, format, sum, tracks, week } from '../study'
import { Modal } from './ui'
import type { Props } from './ui'

const weekdays = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
const timeValue = (value:number) => Number.isFinite(value)
  ? [Math.floor(value/60),value%60].map(n=>String(n).padStart(2,'0')).join(':') : ''
const asMinutes=(s:string)=>{
  if(!s) return NaN
  const [h,m]=s.split(':').map(Number)
  return h*60+m
}

export function WeekPreview({study}:Pick<Props,'study'>) {
  const [open,setOpen]=useState(false)
  if (!open) return <button className="plan-button" onClick={()=>setOpen(true)}><CalendarDays size={18}/>Next 7 days</button>
  const days=preview(study)
  return <Modal title="Next 7 days" close={()=>setOpen(false)}>
    <p>{duration(sum(days.map(d=>d.budget)))} planned. Open a day to see the suggested work. Upcoming tasks adapt as you log progress.</p>
    <div className="week-list">{days.map(({today,type,blocks,start,budget},i)=>
      <details key={today} open={i===0}>
        <summary><b>{i===0?'Today':dayName(today)}, {format(today)}</b>
          <span>{type==='work'?'Workday':'Off day'} · {duration(budget)}</span><ChevronDown size={17}/></summary>
        <small>Week {week({...study,today})} · Starts at {clockTime(start)}</small>
        {blocks.map(b=><div key={b.record.id} className="preview-row">
          <span>{clockTime(b.start)}</span>
          <div><b>{b.label}</b><small>{b.items[0]} · {b.reason}</small></div>
          <span>{duration(b.record.minutes)}</span>
        </div>)}
      </details>
    )}</div>
  </Modal>
}

export function SettingsDialog({study,save,busy,close}:Props&{close:()=>void}) {
  const [draft,setDraft]=useState(()=>({...preferences(study)}))
  const [original]=useState(()=>settingRecord(study))
  const [error,setError]=useState('')
  const valid=validWindow(draft.workStart,draft.workMinutes)&&validWindow(draft.offStart,draft.offMinutes)
  const current=schedule(study,draft)
  const blocks=valid?plan(study,draft):[]
  function toggle(day:number){
    const days=draft.workdays
    const workdays=days.includes(day)?days.filter(d=>d!==day):[...days,day].sort()
    setDraft({...draft,workdays})
  }
  async function submit(event:FormEvent){
    event.preventDefault()
    if(!valid||busy) return
    const ok=await save(entry('settings','planner',study.today,DSA,'Study preferences',{
      status:'saved',detail:JSON.stringify(draft),revision:original?.revision??0
    }))
    if(ok) close()
    else setError('Could not save. Reopen your preferences to check for changes.')
  }
  function windowFields(type:'work'|'off'){
    const start=type==='work'?'workStart':'offStart'
    const minutes=type==='work'?'workMinutes':'offMinutes'
    const name=type==='work'?'Workday':'Off day'
    const valid=validWindow(draft[start],draft[minutes])
    return <fieldset className="time-fields">
      <legend>{name}</legend>
      <label>Start time<input aria-label={name+' start'} type="time" required value={timeValue(draft[start])}
        onChange={e=>setDraft({...draft,[start]:asMinutes(e.target.value)})}/></label>
      <label>Study minutes<input aria-label={name+' minutes'} required type="number" step="5" min="60" max="480" value={draft[minutes]||''}
        onChange={e=>setDraft({...draft,[minutes]:Number(e.target.value)})}/></label>
      {valid?<small>{duration(draft[minutes])} study · Ends at {clockTime(draft[start]+draft[minutes]+20)}</small>
        :<small role="alert">Choose 60–480 minutes in steps of five and finish by midnight, including breaks.</small>}
    </fieldset>
  }
  return <Modal title="Personalize your plan" close={close}>
    <form className="stack preferences" onSubmit={submit}>
      <fieldset><legend>Your workdays</legend>
        <div className="workdays">{[1,2,3,4,5,6,0].map(i=><button key={i} type="button" aria-pressed={draft.workdays.includes(i)}
          onClick={()=>toggle(i)}>{weekdays[i]}</button>)}</div>
        <small>Unselected days use your off-day schedule.</small>
      </fieldset>
      {windowFields('work')}{windowFields('off')}
      <small>Times are in India time. A 10-minute break between sessions is extra.</small>
      <label>Priority track<select value={draft.priority} onChange={e=>setDraft({...draft,priority:e.target.value as Settings['priority']})}>
        <option value="Auto">Automatic</option>{tracks.map(t=><option key={t}>{t}</option>)}
      </select></label>
      <small>Automatic splits study time evenly. A priority gives that subject about two thirds of the available time.</small>
      {valid && <div className="allocation">
        <b>Today · {current.type==='work'?'Workday':'Off day'}{current.row.status!=='auto'?' override':''}</b>
        {blocks.map(b=><div key={b.record.id}><span>{b.label}</span><span>{duration(b.record.minutes)}</span></div>)}
        <small>Finished blocks keep their recorded minutes.</small>
      </div>}
      {error&&<p role="alert">{error}</p>}
      <div className="actions"><button type="button" onClick={()=>setDraft({...defaults})}>Use defaults</button>
        <button className="primary" disabled={!valid||busy}>Save plan</button></div>
    </form>
  </Modal>
}

export function PlannerControls(props:Props){
  const [open,setOpen]=useState(false)
  return <div className="actions plan-buttons">
    <WeekPreview study={props.study}/>
    <button className="plan-button" onClick={()=>setOpen(true)}><SlidersHorizontal size={18}/>Personalize</button>
    {open&&<SettingsDialog {...props} close={()=>setOpen(false)}/>}
  </div>
}
