import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Plus, Search, X } from 'lucide-react'
import { findProblems, problemCatalog, problemKey } from '../dsa'
import { Modal } from './ui'
import { sheetProblem } from '../sheet'
import type { Props } from './ui'

type PickerProps=Pick<Props,'study'|'busy'>&{
  problems:string[]
  extra?:string
  fixed:boolean
  close:()=>void
  submit:(titles:string[])=>Promise<boolean>
}

export function ProblemPicker({study,busy,problems,extra,fixed,close,submit}:PickerProps){
  const [query,setQuery]=useState('')
  const [limit,setLimit]=useState(12)
  const [selected,setSelected]=useState(extra?[...problems,extra]:problems)
  const [error,setError]=useState('')
  const search=useRef<HTMLInputElement>(null)
  const catalog=useMemo(()=>problemCatalog(study),[study])
  const {matches,custom}=findProblems(catalog,query,selected)
  const chosen=new Set(selected.map(problemKey))
  const locked=fixed?problems.length:0
  const changed=selected.length!==problems.length||selected.some((x,i)=>x!==problems[i])
  useEffect(()=>{search.current?.focus()},[])

  function select(title:string){
    if(!title||busy||chosen.has(problemKey(title)))return
    setSelected([...selected,title])
    setQuery('')
    setLimit(12)
    search.current?.focus()
  }
  async function saveSelection(){
    if(busy||!changed||!selected.length)return
    setError('')
    if(await submit(selected))close()
    else setError('Could not confirm your selection. Close this window and reload to check the saved list.')
  }

  return <Modal title={extra?'Add to Today':'Choose a problem'} close={close}>
    <div className="problem-picker">
      <p>{extra?extra+' is selected. Saving this list won’t record a result or minutes.':'Search your plan, Striver’s A2Z and your DSA log, or type a new title.'}</p>
      <label className="input"><Search size={19}/>
        <input type="search" ref={search} value={query} aria-label="Search or enter a problem title"
          placeholder="Search or enter a problem title" maxLength={160}
          onChange={e=>{setQuery(e.target.value);setLimit(12)}}
          onKeyDown={e=>{
            if(e.key==='Enter'&&!e.nativeEvent.isComposing&&query.trim()){
              e.preventDefault()
              select(matches[0]?.title??custom)
            }
          }}/>
      </label>
      {custom&&<button className="new-title" disabled={busy} onClick={()=>select(custom)}>
        <Plus size={18}/><span>Use my title “{custom}”</span>
      </button>}
      {matches.length>0?<div className="picker-results" key={query} role="group" aria-label="Available problems">
        {matches.slice(0,limit).map(({title,week,status})=>{
          const included=chosen.has(problemKey(title))
          return <button className="picker-option" key={title} disabled={included||busy}
            aria-label={(included?'Selected ':'Select ')+title} onClick={()=>select(title)}>
            <span>{title}<span className="picker-meta">{[week?'Week '+week:'',sheetProblem(title)?'A2Z':'',status].filter(Boolean).join(' · ')||'Previous list'}</span></span>
            {included?<Check className="mint" size={19}/>:<Plus size={19}/>}
          </button>
        })}
        {matches.length>limit&&<button className="plain mint" onClick={()=>setLimit(limit+12)}>Show more</button>}
      </div>:!custom&&<span className="picker-meta">Already selected for today.</span>}
      <div className="picker-summary" role="status">
        <b>Today’s list · {selected.length}</b>
        <span className="picker-meta">{locked?locked+' already saved. New choices go at the end.':
          'Remove any suggestion you want to replace before saving.'}</span>
      </div>
      {selected.length>locked&&<div className="picker-selection">
        {selected.slice(locked).map(title=><button key={title} aria-label={'Remove '+title} disabled={busy}
          onClick={()=>setSelected(selected.filter(x=>x!==title))}><span>{title}</span><X size={15}/></button>)}
      </div>}
      {error&&<span role="alert">{error}</span>}
      <div className="picker-footer">
        <button className="plain" onClick={close}>Cancel</button>
        <button className="primary" disabled={!changed||!selected.length||busy} onClick={saveSelection}>
          <Check size={18}/>{busy?'Saving…':'Save selection'}
        </button>
      </div>
    </div>
  </Modal>
}
