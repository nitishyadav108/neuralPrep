import { useState } from 'react'
import { Bookmark, Check, Clock, Terminal } from 'lucide-react'
import { done,entry } from '../study'
import type { Props } from '../components/ui'
import { exercises } from '../practice'
import { Code, ExerciseSelect } from '../components/Exercise'
import { Chat, Mode } from '../components/Coach'
import { readExercise, rememberExercise } from '../browserState'

export function Tutor(props:Props) {
  const [index,setIndex]=useState(readExercise)
  return <Practice key={index} {...props} index={index} setIndex={i=>{setIndex(i);rememberExercise(i)}}/>
}
function Practice({study,save,busy,index,setIndex}:Props&{index:number,setIndex:(i:number)=>void}){
  const ex=exercises[index]
  const [online,setOnline]=useState(false)
  const [pending,setPending]=useState(false)
  const [history,setHistory]=useState<{question:string,reply:string}[]>([])
  const mark=study.entries.find(x=>x.id==='bookmark-ex'+index)??entry('bookmark','ex'+index,study.today,ex.track,ex.title,{detail:ex.prompt,status:'open'})
  const key=study.today+'-ex'+index
  const practice=study.entries.find(x=>x.id==='practice-'+key)??entry('practice',key,study.today,ex.track,ex.title,{status:'open'})
  return <div className="tutor">
    <header className="top"><h1>AI Tutor</h1><Mode index={index} online={online} pending={pending} activate={turns=>{setHistory(turns);setOnline(true)}} disconnect={()=>setOnline(false)}/></header>
    <div className="duo">
      <section className="card problem"><header><h2><Terminal className="mint"/> {ex.title}</h2><span className="badge"><Clock size={17}/>15 min</span></header>
        <p>{ex.prompt}</p><Code source={ex.code}/><ExerciseSelect index={index} setIndex={setIndex}/></section>
      <Chat index={index} online={online} pending={pending} setPending={setPending} history={history} add={turn=>setHistory(old=>[...old.slice(-15),turn])} disconnect={()=>setOnline(false)}/>
    </div>
    <footer className="actions"><button disabled={busy} onClick={()=>void save({...mark,status:done(mark)?'open':'done',day:study.today})}><Bookmark size={20} fill={done(mark)?'currentColor':'none'}/>{done(mark)?'Saved for revision':'Save for revision'}</button>
      <button disabled={busy} className="primary" onClick={()=>void save({...practice,status:done(practice)?'open':'done'})}><Check size={20}/>{done(practice)?'Completed today':'Mark complete'}</button></footer>
  </div>
}
