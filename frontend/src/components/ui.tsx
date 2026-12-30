import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Check, X } from 'lucide-react'
import type { Study,Save,Entry } from '../study'
export type Props = {study:Study,save:Save,busy:boolean}
export function Modal({title,children,close}:{title:string,children:ReactNode,close:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const el=ref.current!; el.showModal();return ()=>el.close()},[])
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={e=>{e.preventDefault();close()}}
    onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <section><header><h2 id="dialog-title">{title}</h2><button type="button" aria-label="Close" className="plain" onClick={close}><X/></button></header>{children}</section>
  </dialog>
}
export function Toggle({checked,onChange,label,disabled=false}:{checked:boolean,onChange:()=>void,label:string,disabled?:boolean}) {
  return <button type="button" role="checkbox" aria-label={label} aria-checked={checked} disabled={disabled} className={'check '+(checked?'checked':'')} onClick={onChange}>{checked&&<Check size={16} strokeWidth={3}/>}</button>
}
export function Ring({value,children}:{value:number,children:ReactNode}) {
  return <div className="ring" style={{background:'conic-gradient(var(--mint) '+value+'%, #3b404c 0)'}}><div>{children}</div></div>
}
export const dateSort = (a:Entry,b:Entry)=>b.day.localeCompare(a.day)||a.title.localeCompare(b.title)
