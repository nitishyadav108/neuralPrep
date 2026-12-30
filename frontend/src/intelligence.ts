import { complexities } from '../../shared/attempt.js'
import { attemptHistory, latestMetrics } from './attempts.ts'
import { dsaWeeks } from './curriculum.ts'
import { problemKey, problemLog, suggestions } from './dsa.ts'
import { followsSheet, sheetProblem } from './sheet.ts'
import { difference, format, outline, reviews, type Study } from './study.ts'

export function reviewLabel(today:string, due:string) {
  const days=difference(due,today)
  if (days===0) return 'Today'
  if (days===1) return 'Tomorrow'
  if (days<0) return -days+'d overdue'
  return 'In '+days+' days'
}

export function problemIntelligence(study:Study,title:string) {
  const result=problemLog(study,title)
  const sheet=sheetProblem(title)
  const key=problemKey(title)
  const week=dsaWeeks.findIndex(group=>group.some(name=>problemKey(name)===key))
  const topic=sheet?.topic??(week>=0?outline(week+1)[0]:'Custom problem')
  const history=result?attemptHistory(study,result):[]
  const latest=history.at(-1)
  const first=history[0]
  const best=complexities.find(cost=>history.some(x=>x.status==='Solved' && x.complexity===cost))
  const saved=first?.minutes && latest?.minutes && history.length>1 ? first.minutes-latest.minutes : null
  const due=result?.status==='Solved'?reviews(study).find(row=>row.item.id==='review-'+result.id)?.due:undefined
  return { result,sheet,topic,history,latest,first,best,saved,due }
}

// Status determines urgency. Among equally urgent results, prioritise low
// confidence, a recorded mistake and then the oldest due date.
export function practiceNext(study:Study) {
  const metrics=latestMetrics(study.entries)
  const dueDates=new Map(reviews(study).map(({item,due})=>[item.id,due]))
  const candidates=study.entries.filter(x=>x.kind==='dsa').map(result=>{
    const due=dueDates.get('review-'+result.id)
    const confidence=metrics.get(result.id)?.confidence
    const mistake=!!metrics.get(result.id)?.mistake
    const priority=result.status==='Revisit'?0:result.status==='Attempted'?1:2
    return { result, due, confidence, mistake, priority }
  }).filter(x=>x.priority<2 || (x.due && x.due<=study.today))
  candidates.sort((a,b)=>a.priority-b.priority || (a.confidence??3)-(b.confidence??3)
    || Number(b.mistake)-Number(a.mistake)
    || (a.due??a.result.day).localeCompare(b.due??b.result.day) || a.result.id.localeCompare(b.result.id))
  if (candidates.length) {
    const {result,due,confidence,mistake}=candidates[0]
    const reason=result.status==='Revisit'?'You marked this for another try.':
      result.status==='Attempted'?'You attempted this and haven’t solved it yet.':
      due===study.today?'Your review is due today.':'Your review was due '+format(due!)+'.'
    const tip=confidence && confidence<=2?' Confidence was '+confidence+'/5. Try it without hints.':
      mistake?' Review your last mistake before retrying.':''
    return {title:result.title,reason:reason+tip}
  }
  const next=suggestions(study)[0]
  if (next) return {title:next.title,reason:followsSheet(study)?'Next unsolved problem on your A2Z sheet.':
    'Next unsolved problem from your Java plan.'}
}
