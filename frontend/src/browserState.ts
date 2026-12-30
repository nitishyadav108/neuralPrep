import { exercises } from './practice.ts'
import { tracks, type Track } from './study.ts'

// Storage access itself can throw when a browser restricts site data.
export function readLocal(key:string) {
  try { return localStorage.getItem(key) } catch { return null }
}

export function writeLocal(key:string, value:string|null) {
  try {
    if (value===null) localStorage.removeItem(key)
    else localStorage.setItem(key,value)
    return true
  } catch { return false }
}

export function readExercise() {
  try {
    const value=sessionStorage.getItem('exercise')
    const index=Number(value)
    return Number.isInteger(index)&&exercises[index] ? index : 0
  } catch { return 0 }
}

export function rememberExercise(index:number) {
  try { sessionStorage.setItem('exercise',String(index)) }
  catch { /* The current page still holds the selection. */ }
}

export type TimerState={minutes:number,remaining:number,end:number,track:Track,key:string,started:boolean}
export const durations=[5,15,20,25,30,45,60]
export const timerKey='neuralprep-timer'

export function readTimer():TimerState|undefined {
  const saved=readLocal(timerKey)
  if (!saved) return
  try {
    const timer=JSON.parse(saved)
    if (timer && durations.includes(timer.minutes) && tracks.includes(timer.track) &&
        Number.isInteger(timer.remaining) && timer.remaining>=0 && timer.remaining<=timer.minutes*60 &&
        Number.isSafeInteger(timer.end) && timer.end>=0 && typeof timer.started==='boolean' &&
        typeof timer.key==='string' && /^[a-z0-9-]{1,90}$/.test(timer.key)) return timer
  } catch { /* Leave the original value alone until the learner changes the timer. */ }
}
