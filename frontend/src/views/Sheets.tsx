import { useState } from 'react'
import { ArrowUpRight, BookOpen, Check, Code2, ListChecks, Plus, Search } from 'lucide-react'
import { dailyQuestions, problemKey, problemLog, recordResult } from '../dsa'
import { plan } from '../planner'
import { ProblemEditor } from '../components/ProblemEditor'
import { InsightsButton } from '../components/ProblemIntelligence'
import { ProblemPicker } from '../components/ProblemPicker'
import { Resources } from '../components/Resources'
import { followsSheet, lessonRecord, officialSheet, practices, sheetItems, sheetStatus, sourceSetting, topics } from '../sheet'
import type { SheetItem } from '../sheet'
import { completion, done, DSA, results, type Entry } from '../study'
import { Ring, type Props } from '../components/ui'
import '../sheets.css'

const lessonCount=sheetItems.length-practices.length

export function Sheets(props:Props){
  const {study,save,busy}=props
  const [lesson,setLesson]=useState(false)
  const [topic,setTopic]=useState('')
  const [query,setQuery]=useState('')
  const [level,setLevel]=useState('')
  const [filter,setFilter]=useState('')
  const [limit,setLimit]=useState(15)
  const [editing,setEditing]=useState<Entry>()
  const [adding,setAdding]=useState<SheetItem>()
  const [message,setMessage]=useState('')
  const {status,complete,solved,read}=sheetStatus(study)
  const sheet=followsSheet(study)
  const session=plan(study).find(block=>block.track===DSA)
  const queued=dailyQuestions(study)
  const fixed=queued.length>0||done(session?.record)
  const assigned=queued.length?queued:session?.questions??[]
  const onList=new Set(assigned.map(problemKey))
  const term=query.trim().toLowerCase()
  const groups=topics.map(({topic,items})=>({topic,items:items.filter(x=>x.lesson===lesson)}))
    .filter(group=>group.items.length)
  const matches=sheetItems.filter(item=>item.lesson===lesson&&(!topic||topic===item.topic)
    &&(!level||item.level===level)&&(!filter||filter===status(item))&&item.search.includes(term))
  function reset(){
    setTopic('');setLevel('');setFilter('');setQuery('');setLimit(15)
  }
  function selectTopic(name:string){
    setTopic(name);setLimit(15)
  }
  async function changeSource(){
    setMessage('')
    const ok=await save({...sourceSetting(study),day:study.today,detail:sheet?'plan':'a2z'})
    setMessage(ok?'Daily source saved. '+(fixed?'Your current list is unchanged.':'See Today for the new suggestions.'):'Could not confirm the change. Reload to check your source.')
  }
  async function toggleLesson(item:SheetItem){
    const record=lessonRecord(study,item)
    const ok=await save({...record,day:study.today,status:done(record)?'open':'done'})
    setMessage(ok?item.title+(done(record)?' reopened.':' completed.'):'Could not confirm the lesson. Reload to check.')
  }
  const total=practices.length
  return <div className="sheets">
    <header className="top">
      <h1>Striver’s A2Z</h1>
      <a className="sheet-source" href={officialSheet} target="_blank" rel="noopener noreferrer">Open on takeUforward <ArrowUpRight size={17}/></a>
    </header>
    <section className="card sheet-overview" aria-label="A2Z progress">
      <Ring value={completion(solved,total)}><strong>{completion(solved,total)}%</strong></Ring>
      <div className="sheet-total"><h2>{solved} / {total} solved</h2>
        <p>{read} / {lessonCount} lessons completed</p>
        <a href="#dsa">View shared DSA log <ArrowUpRight size={16}/></a>
      </div>
      <div className="sheet-source-choice">
        <strong>Daily questions</strong>
        <div className="segment" role="group" aria-label="Daily question source">
          <button aria-pressed={!sheet} disabled={busy} onClick={()=>{if(sheet)void changeSource()}}>My plan</button>
          <button aria-pressed={sheet} disabled={busy} onClick={()=>{if(!sheet)void changeSource()}}>Striver’s A2Z</button>
        </div>
        <small>{sheet?'Retries first, then unsolved A2Z problems in order.':'Your existing 26-week plan.'} Saved lists stay in place.</small>
      </div>
    </section>
    <div className="sheet-notice" role="status">{message}{message&&<a href="#today/dsa">Open Today</a>}</div>
    <div className="sheet-layout">
      <section className="card sheet-nav" aria-label="Browse by topic">
        <h2>Topics</h2>
        <button aria-pressed={!topic} onClick={()=>selectTopic('')}><span>All topics</span><span>{lesson?read:solved}/{lesson?lessonCount:total}</span></button>
        {groups.map(group=><button key={group.topic} aria-pressed={topic===group.topic} onClick={()=>selectTopic(group.topic)}>
          <span>{group.topic}</span><span>{group.items.filter(complete).length}/{group.items.length}</span>
        </button>)}
      </section>
      <section className="card sheet-list" aria-label="A2Z practice list">
        <div className="sheet-tabs">
          <button aria-pressed={!lesson} onClick={()=>{if(lesson){setLesson(false);reset()}}}><Code2 size={18}/>Problems</button>
          <button aria-pressed={lesson} onClick={()=>{if(!lesson){setLesson(true);reset()}}}><BookOpen size={17}/>Lessons</button>
        </div>
        <div className="sheet-filters">
          <label className="input"><Search size={18}/><input type="search" value={query} aria-label="Search A2Z" placeholder="Search A2Z" onChange={e=>{setQuery(e.target.value);setLimit(15)}}/></label>
          <select className="sheet-topic" aria-label="Topic" value={topic} onChange={e=>selectTopic(e.target.value)}>
            <option value="">All topics</option>
            {groups.map(group=><option key={group.topic} value={group.topic}>{group.topic} · {group.items.filter(complete).length}/{group.items.length}</option>)}
          </select>
          <select aria-label="Difficulty" value={level} onChange={e=>{setLevel(e.target.value);setLimit(15)}}>
            <option value="">All levels</option>{(lesson?['Intro','Basic','Core','Pro']:['Basic','Core','Pro']).map(v=><option key={v}>{v}</option>)}
          </select>
          <select aria-label="Sheet status" value={filter} onChange={e=>{setFilter(e.target.value);setLimit(15)}}>
            <option value="">All statuses</option>
            {['Not started',...lesson?['Completed']:results].map(v=><option key={v}>{v}</option>)}
          </select>
        </div>
        <div className="sheet-meta"><span aria-live="polite">{matches.length} {lesson?'lesson':'problem'}{matches.length===1?'':'s'} · {topic||'All topics'}</span>
          {(topic||level||filter||query)&&<button className="plain mint" onClick={reset}>Clear filters</button>}
        </div>
        {!matches.length&&<div className="empty"><ListChecks/><h3>No matches</h3><small>Try another title, level or status.</small></div>}
        {matches.slice(0,limit).map(item=>{
          const state=status(item)
          const included=onList.has(item.key)
          return <article key={item.topic+item.id} className="sheet-row" aria-label={item.title}>
            <div className="sheet-copy">
              <small>{item.topic} · {item.group}</small>
              <div className="sheet-title"><h3>{item.title}</h3><span className={'level level-'+item.level}>{item.level}</span></div>
              {item.alias&&<small>Also listed as {item.alias}</small>}
              <Resources item={item}/>
            </div>
            <div className="sheet-actions">
              {lesson?<button aria-pressed={complete(item)} disabled={busy} onClick={()=>void toggleLesson(item)}>
                {complete(item)&&<Check size={15}/>}{complete(item)?'Completed':'Mark complete'}</button>:<>
                <button aria-label={'Log '+item.title} className={complete(item)?'outline':''} disabled={busy}
                  onClick={()=>setEditing(problemLog(study,item.title)??recordResult(study,item.title,'Attempted'))}>
                  {complete(item)&&<Check size={15}/>}{state==='Not started'?'Log result':state}
                </button>
                <InsightsButton {...props} title={item.title}/>
                {included?<a href="#today/dsa" className="mint">{fixed?'On Today’s list':'Suggested today'}</a>:
                  <button className="plain mint" aria-label={'Add '+item.title+' to Today'} disabled={busy||!session}
                    onClick={()=>setAdding(item)}><Plus size={15}/>Today</button>}
              </>}
            </div>
          </article>
        })}
        {matches.length>limit&&<button className="more-sheet" onClick={()=>setLimit(limit+25)}>Show more ({matches.length-limit} left)</button>}
        <small className="sheet-foot">Links open on the provider’s site. TUF+ items may require a subscription.</small>
      </section>
    </div>
    {editing&&<ProblemEditor {...props} initial={editing} fixed close={()=>setEditing(undefined)}/>}
    {adding&&<ProblemPicker study={study} busy={busy} problems={assigned} fixed={fixed} extra={adding.title}
      close={()=>setAdding(undefined)} submit={async problems=>{
        const ok=await save({day:study.today,problems})
        if(ok)setMessage('Today’s list saved.')
        return ok
      }}/>}
  </div>
}
