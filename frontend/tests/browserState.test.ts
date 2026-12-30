import test from 'node:test'
import assert from 'node:assert/strict'
import { readExercise, readLocal, readTimer, rememberExercise, timerKey, writeLocal } from '../src/browserState.ts'

// Use in-memory values only. Each Node test file has a separate process.
const values=new Map<string,string>()
const storage={
  getItem:(key:string)=>values.get(key)??null,
  setItem:(key:string,value:string)=>values.set(key,value),
  removeItem:(key:string)=>values.delete(key)
}
for(const key of ['localStorage','sessionStorage']){
  Object.defineProperty(globalThis,key,{configurable:true,value:storage})
}

test('invalid timer data stays untouched and a stale exercise selection opens the first example',()=>{
  for(const data of ['{bad','null','42','{"minutes":15}','{"track":{}}']){
    values.set(timerKey,data)
    assert.equal(readTimer(),undefined)
    assert.equal(values.get(timerKey),data)
  }
  for(const index of ['-1','2','3','4','0.5','invalid']){
    values.set('exercise',index)
    assert.equal(readExercise(),0)
  }
})

test('timer, selected exercise and draft can be restored independently',()=>{
  const timer={minutes:15,remaining:900,track:'PL/SQL',started:true,end:Date.now()+900000,key:'example-session'}
  assert.ok(writeLocal(timerKey,JSON.stringify(timer)))
  rememberExercise(1)
  assert.ok(writeLocal('note-example','practice'))
  assert.equal(readLocal('note-example'),'practice')
  assert.ok(writeLocal('note-example',null))
  assert.equal(readLocal('note-example'),null)
  assert.deepEqual(readTimer(),timer)
  assert.equal(readExercise(),1)
})

test('blocked browser storage cannot interrupt the page or pretend a draft was saved',t=>{
  for(const key of ['localStorage','sessionStorage']){
    Object.defineProperty(globalThis,key,{configurable:true,get(){throw new Error('Storage blocked')}})
    t.after(()=>Object.defineProperty(globalThis,key,{configurable:true,value:storage}))
  }
  assert.equal(readTimer(),undefined)
  assert.equal(readExercise(),0)
  assert.doesNotThrow(()=>rememberExercise(1))
  assert.equal(readLocal('note-example'),null)
  assert.equal(writeLocal('note-example','draft'),false)
  assert.equal(writeLocal('note-example',null),false)
})
