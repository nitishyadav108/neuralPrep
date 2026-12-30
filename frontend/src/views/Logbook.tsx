import { useState } from 'react'
import { ProblemEditor, splitDetail } from '../components/ProblemEditor'
import { ArrowUpRight, Pencil, Plus, Search } from 'lucide-react'
import {dateSort} from '../components/ui'
import type {Props} from '../components/ui'
import {DSA,entry,format,results,progress} from '../study'
import type {Entry} from '../study'
import { followsSheet } from '../sheet'
import { InsightsButton } from '../components/ProblemIntelligence'
import { practiceNext } from '../intelligence'

export function Logbook(props:Props){
  const {study,save,busy}=props
  const title='DSA log', label='problem', hint='Approach, complexity and edge cases'
  const [query,setQuery]=useState('')
  const [filter,setFilter]=useState('')
  const [draft,setDraft]=useState<Entry>()
  const records=study.entries.filter(x=>x.kind==='dsa'&&x.track===DSA).sort(dateSort)
  const solved=progress(records,DSA)
  const next=practiceNext(study)
  const shown=records.filter(x=>(!filter||x.status===filter)&&(x.title+' '+x.detail).toLowerCase().includes(query.trim().toLowerCase()))
  function edit(item?:Entry){
    setDraft(item??entry('dsa',crypto.randomUUID(),study.today,DSA,'',{status:results[0]}))
  }
  return <>
    <header className="top"><div><h1>{title}</h1><p>{followsSheet(study)||solved>230?solved+' solved across all lists':solved+' of 230 problems solved'}</p></div>
      <button className="primary" onClick={()=>edit()}><Plus/>Add {label}</button></header>
    {next&&<section className="card practice-next" aria-label="Practice next">
      <div className="grow"><small>Practice next</small><h2>{next.title}</h2><p>{next.reason}</p></div>
      <InsightsButton {...props} title={next.title} recommendation/>
    </section>}
    <section className="card">
      <div className="filters"><label className="input"><Search size={19}/><input type="search" placeholder={'Search '+title.toLowerCase()} aria-label="Search entries" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <select aria-label="Filter status" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All statuses</option>{results.map(x=><option key={x}>{x}</option>)}</select></div>
      {!shown.length&&<div className="empty"><h2>{records.length?'No matching entries':'Your first '+label}</h2><p>{records.length?'Try another search or status.':hint+'.'}</p>
        {records.length===0&&<button className="outline" onClick={()=>edit()}>Add {label}<ArrowUpRight size={18}/></button>}</div>}
      {shown.map(x=><article className="row record" key={x.id}><div className="grow"><h3>{x.title}</h3><small>{format(x.day,{day:'numeric',month:'short',year:'numeric'})} · {x.track}</small>{splitDetail(x.detail).notes&&<p className="detail">{splitDetail(x.detail).notes}</p>}
        {splitDetail(x.detail).code&&<details className="saved-code"><summary>Java solution</summary><pre>{splitDetail(x.detail).code}</pre></details>}</div>
        <span className="pill">{x.status}</span><InsightsButton {...props} title={x.title}/>
        <button aria-label={'Edit '+x.title} onClick={()=>edit(x)}><Pencil size={17}/></button></article>)}
    </section>
    {draft&&<ProblemEditor study={study} save={save} busy={busy} initial={draft} close={()=>setDraft(undefined)}/>}
  </>
}
