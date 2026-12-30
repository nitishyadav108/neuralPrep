import { exercises } from '../practice'

export function Code({source}:{source:string}) {
  return <pre className="code">{source.split('\n').map((line,i)=><span className="line" key={i}><span>{i+1}</span><code>
    {line.split(/(\b(?:DECLARE|BEGIN|END|SELECT|FROM|WHERE|FILTER|GROUP BY|AS|LEFT|JOIN|ON|for|int|NUMBER|DBMS_OUTPUT.PUT_LINE)\b|'[^']*'|\b\d+\b)/g).map((part,j)=>
      j%2?<em key={j} className={part.startsWith("'")||/^\d/.test(part)?'mint':part.includes('.')||part==='NUMBER'?'blue':'lilac'}>{part}</em>:part)}
  </code></span>)}</pre>
}
export function ExerciseSelect({index,setIndex}:{index:number,setIndex:(i:number)=>void}) {
  return <select aria-label="Practice language" value={index} onChange={e=>setIndex(+e.target.value)}>{exercises.map((x,i)=><option key={i} value={i}>{x.language}</option>)}</select>
}
