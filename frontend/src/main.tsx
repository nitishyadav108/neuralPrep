import { Component, type ReactNode, useEffect,useRef,useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Home, Calendar, Layers, Code2, Sparkle, Menu, X, RefreshCw, ChevronDown, ListChecks } from 'lucide-react'
import type { StudyChange, Entry, Study } from './study'
import { withEntry } from './study'
import { Dashboard } from './views/Dashboard'
import { Today } from './views/Today'
import { Topics } from './views/Topics'
import { Tutor } from './views/Tutor'
import { Logbook } from './views/Logbook'
import { Sheets } from './views/Sheets'
import { Modal } from './components/ui'
import './styles.css'

const pages=[
  ['dashboard','Dashboard',Home],['today','Today',Calendar],['topics','Topics',Layers],
  ['sheets','DSA sheets',ListChecks],['dsa','DSA log',Code2],['tutor','AI Tutor',Sparkle]
] as const
const route=()=>pages.find(p=>p[0]===location.hash.slice(1).split('/')[0])??pages[0]
const studyTimeout=8000

// A failure in one page should leave the navigation and a way to recover.
class PageBoundary extends Component<{children:ReactNode,name:string}> {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    if (!this.state.failed) return this.props.children
    return <section className="card" role="alert">
      <h1>Couldn’t open {this.props.name}</h1>
      <p>Choose another page or reload to try again.</p>
      <button onClick={()=>location.reload()}><RefreshCw size={16}/>Reload</button>
    </section>
  }
}

function App(){
  const [[page,name],setPage]=useState(route)
  const [menu,setMenu]=useState(false)
  const [profile,setProfile]=useState(false)
  const [study,setStudy]=useState<Study>()
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const lock=useRef(false)
  async function readStudy(){
    try {
      const res=await fetch('/api/study',{cache:'no-store',signal:AbortSignal.timeout(studyTimeout)})
      if(!res.ok)throw Error()
      setStudy(await res.json())
      setError('')
      return true
    }catch{
      setError('Could not load your study plan. Check that NeuralPrep is running, then reload.')
      return false
    }
  }
  async function load(){
    // Keep a slow reload from overwriting a newer save.
    if(lock.current)return
    lock.current=true
    setBusy(true)
    try {await readStudy()}
    finally {lock.current=false;setBusy(false)}
  }
  useEffect(()=>{
    void load()
    const change=()=>{setPage(route());setMenu(false);window.scrollTo(0,0);document.querySelector('main')?.focus()}
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')setMenu(false)}
    window.addEventListener('hashchange',change)
    window.addEventListener('keydown',escape)
    return ()=>{window.removeEventListener('hashchange',change);window.removeEventListener('keydown',escape)}
  },[])
  useEffect(()=>{document.title=name+' · NeuralPrep'},[name])
  useEffect(()=>{
    const tick=setInterval(()=>{
      const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(new Date())
      if(study&&today>study.today&&!lock.current) void load()
    },60000)
    return ()=>clearInterval(tick)
  },[study])
  async function save(item:StudyChange) {
    if(lock.current)return false
    lock.current=true
    setBusy(true)
    try{
      const session='problems' in item
      const response=await fetch(session?'/api/dsa-session':'/api/entries',{method:'PUT',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(item),signal:AbortSignal.timeout(studyTimeout)})
      if(!response.ok){
        if(response.status===409){
          if(await readStudy())setError('This record changed in another tab. The latest version has been loaded. Check it before saving again.')
        }else setError(response.status===400?'Please check the date and details before saving.':'Save failed. Check the database and retry.')
        return false
      }
      const saved:Entry|Entry[]=await response.json()
      const changes=Array.isArray(saved)?saved:[saved]
      setStudy(old=>old&&changes.reduce(withEntry,old))
      setError('')
      return true
    } catch {
      setError('kind' in item&&item.kind==='plan'
        ? 'Could not confirm the schedule change. Reload to check your saved plan before trying again.'
        : 'Could not confirm the save. Reload to check your progress before trying again.')
      return false
    }
    finally {lock.current=false; setBusy(false)}
  }
  const props=study&&{study,save,busy}
  return <>
    <a className="skip" href="#content" onClick={e=>{e.preventDefault();document.querySelector('main')?.focus()}}>Skip to content</a>
    <div className="mobilebar"><button aria-label="Open navigation" className="plain" onClick={()=>setMenu(true)}><Menu/></button><img src="/mark.svg" width="28" alt=""/> NeuralPrep</div>
    {menu&&<button aria-label="Close menu" className="shade" onClick={()=>setMenu(false)}/>}
    <aside className={menu?'shown':''}>
      <div className="brand"><img src="/mark.svg" width="37" height="38" alt=""/> NeuralPrep<button aria-label="Close navigation" className="plain mobile" onClick={()=>setMenu(false)}><X/></button></div>
      <nav aria-label="Main">{pages.map(([id,label,Icon])=><a key={id} href={'#'+id} aria-current={id===page?'page':undefined} onClick={()=>setMenu(false)}><Icon/>{label}</a>)}</nav>
      <button className="profile" onClick={()=>setProfile(true)}><span className="avatar">NY</span>Nitish Yadav<ChevronDown size={17}/></button>
    </aside>
    <main id="content" tabIndex={-1}>
      {error&&<div role="alert" className="error">{error}<button disabled={busy} onClick={load}><RefreshCw size={16}/>Reload</button></div>}
      <PageBoundary key={page} name={name}>
        {!props?!error&&<p role="status">Loading your study plan…</p>:
        page==='dashboard'?<Dashboard {...props}/>:page==='today'?<Today {...props}/>:page==='topics'?<Topics {...props}/>:
        page==='tutor'?<Tutor {...props}/>:page==='sheets'?<Sheets {...props}/>:<Logbook {...props}/>}
      </PageBoundary>
    </main>
    {profile&&<Modal title="Nitish Yadav" close={()=>setProfile(false)}><p>Your 26-week study plan started on {study?.startedOn}. The study day changes at midnight in India.</p><p>Progress stays in your local NeuralPrep database. Guided practice works offline.</p></Modal>}
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
