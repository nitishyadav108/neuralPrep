import { useEffect, useRef, useState } from 'react'
import { Code2, Lightbulb, MessageCircle, Send, Sparkle, UserRound } from 'lucide-react'
import { answer, exercises } from '../practice'
import { Modal } from './ui'

type Turn = { question: string, reply: string }
type Session = { configured: boolean, history: Turn[] }
type Connection = 'checking' | 'offline' | 'ready' | 'unavailable'
const failures: Record<string, string> = {
  key: 'Google did not authorize the request. Check the key and project permissions.',
  missing: 'The private key is missing or its permissions have changed.',
  quota: 'Google’s API quota was reached. Check your AI Studio usage before trying again.',
  minute: 'You reached the local limit of five requests per minute. Try again in a minute.',
  day: 'You reached 30 Gemini answers today. The local allowance resets at midnight in India.',
  timeout: 'Gemini took too long to respond.',
  busy: 'Another Gemini request is in progress.',
  request: 'Google declined this request. Check the key and try a shorter question.',
  model: 'This model is unavailable to the selected Google project.',
  invalid: 'Gemini did not return a usable answer.',
  network: 'Could not get a response from Gemini.',
}

type ModeProps = {
  index: number
  online: boolean
  pending: boolean
  activate: (turns: Turn[]) => void
  disconnect: () => void
}

export function Mode({ index, online, pending, activate, disconnect }: ModeProps) {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<Connection>('checking')
  const [history, setHistory] = useState<Turn[]>([])
  async function check() {
    setStatus('checking')
    setOpen(true)
    try {
      const res = await fetch('/api/tutor/' + exercises[index].id, {cache:'no-store',signal:AbortSignal.timeout(6000)})
      if (!res.ok) throw Error()
      const data: Session = await res.json()
      setHistory(data.history)
      setStatus(data.configured ? 'ready' : 'offline')
    } catch {
      setStatus('unavailable')
    }
  }

  return <div className="mode-switch">
    <span className="mode"><i/>{online ? 'Gemini · Cloud' : 'Guided practice · Offline'}</span>
    <button className="outline" disabled={pending} onClick={online ? disconnect : check}>
      {online ? 'Go offline' : 'Use Gemini'}
    </button>
    {open && <Modal title="Use Gemini" close={()=>setOpen(false)}>
      {status === 'checking' && <p role="status">Checking local setup…</p>}
      {status === 'offline' && <>
        <p>Save your API key in your own terminal. From the NeuralPrep folder, run</p>
        <pre className="setup-command">./scripts/setup-gemini</pre>
        <p>Paste the key at the hidden prompt. Keep it out of chat. You can check again without restarting the app.</p>
      </>}
      {status === 'unavailable' && <p role="alert">Could not check the local tutor service. Check that NeuralPrep is running.</p>}
      {status === 'ready' && <>
        <p>Local key found. Google will verify it when you send your first question.</p>
        <p>Questions, hints and solution requests send the visible exercise, your message and up to three recent Gemini exchanges for this exercise to Google. Successful chats are saved in your local database.</p>
        <p>Keep secrets and personal data out of prompts. Free-tier content may be used to improve Google products. Your API project determines quotas and charges.</p>
      </>}
      <div className="actions">
        <button onClick={()=>setOpen(false)}>Stay offline</button>
        {status === 'ready'
          ? <button className="primary" onClick={()=>{activate(history);setOpen(false)}}>Enable for this exercise</button>
          : <button disabled={status==='checking'} onClick={check}>Check again</button>}
      </div>
    </Modal>}
  </div>
}

type ChatProps = {
  index: number
  online: boolean
  pending: boolean
  setPending: (state: boolean) => void
  history: Turn[]
  add: (turn: Turn) => void
  disconnect: () => void
}

export function Chat({index, online, pending, setPending, history, add, disconnect}: ChatProps) {
  const exercise = exercises[index]
  const [draft, setDraft] = useState('')
  const [level, setLevel] = useState(0)
  const [local, setLocal] = useState<Turn[]>([])
  const [error, setError] = useState('')
  const [waiting, setWaiting] = useState('')
  const log = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const messages = online ? history : local
  useEffect(()=>{
    if(log.current) log.current.scrollTop = log.current.scrollHeight
  }, [messages, waiting, online, error])
  useEffect(()=>{setError('')},[online])

  async function send(question: string, typed=false) {
    const message = question.trim()
    if (!message || pending) return
    setError('')
    if (!online) {
      const reply = answer(index, message, level)
      if (exercise.hints.includes(reply)) setLevel(Math.min(level + 1, 3))
      setLocal(old=>[...old.slice(-19), {question:message, reply}])
      if (typed) setDraft('')
      return
    }
    setPending(true)
    setWaiting(message)
    try {
      const response = await fetch('/api/tutor/' + exercise.id, {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        signal: AbortSignal.timeout(31000),
        body: JSON.stringify({
          question:message, shareWithGemini:true,
          example: [exercise.label, exercise.prompt, exercise.code].join('\n')
        })
      })
      const data = await response.json()
      if (!response.ok || typeof data.reply !== 'string') {
        setError(failures[data.reason] ?? failures.network)
        return
      }
      add({question:message, reply:data.reply})
      if (typed) setDraft('')
    } catch {
      setError(failures.network)
    } finally {
      setWaiting('')
      setPending(false)
      input.current?.focus()
    }
  }

  const tutor = online ? 'Gemini' : 'Practice guide'
  return <section className="card chat">
    <div className="messages" role="log" aria-live="polite" ref={log}>
      {!messages.length && !waiting && <Bubble name={tutor}
        text={'What looks wrong in this example? Ask for a hint or about '+exercise.concepts.slice(0,2).map(x=>x[0]).join(' or ')+'.'}
        description={online ? 'Gemini answers are saved locally. Check generated code before using it.' : 'Written hints and solutions are available offline.'}/>}
      {messages.map((turn,i)=><div key={i}>
        <Bubble name="You" text={turn.question}/>
        <Bubble name={tutor} text={turn.reply}/>
      </div>)}
      {waiting && <><Bubble name="You" text={waiting}/><p role="status">Waiting for Gemini…</p></>}
      {error && <div className="tutor-error">
        <p role="alert">{error} Your draft is still here.</p>
        <button onClick={disconnect}>Continue offline</button>
      </div>}
      <div className="actions">
        <button className="outline" disabled={pending || (!online && level===3)}
          onClick={()=>send(online ? 'Give me the next hint without revealing the solution.' : 'Give me a hint')}>
          <Lightbulb size={18}/>{!online && level===3 ? 'Hints used' : (online ? history.length : level) ? 'Another hint' : 'Get a hint'}
        </button>
        <button className="outline purple" disabled={pending} onClick={()=>send('Show solution')}>
          <Code2 size={18}/>Show solution
        </button>
      </div>
    </div>
    <div>
      {online && <small className="cloud-notice">Sends to Google · Keep private information out of chat.</small>}
      <form className="input ask" onSubmit={e=>{e.preventDefault();void send(draft,true)}}>
        <MessageCircle/>
        <input ref={input} aria-label="Ask a follow-up" maxLength={1600} value={draft} readOnly={pending}
          onChange={e=>setDraft(e.target.value)} placeholder={online?'Ask Gemini…':'Ask a follow-up…'}/>
        <button className="primary" disabled={pending || !draft.trim()} aria-label={online?'Send to Gemini':'Send'}><Send size={19}/></button>
      </form>
    </div>
  </section>
}

function Bubble({name,text,description}:{name:string,text:string,description?:string}) {
  const user = name === 'You'
  return <div className={'bubble '+(user?'user':'')}>
    <span className="avatar">{user?<UserRound/>:<Sparkle/>}</span>
    <div><h3>{name}</h3><p>{text}</p>{description && <small>{description}</small>}</div>
  </div>
}
