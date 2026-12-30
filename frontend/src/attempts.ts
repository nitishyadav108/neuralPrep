import { currentAttemptId, emptyMetrics, solutionId } from '../../shared/attempt.js'
import type { Entry, Study } from './study.ts'

export type Metrics = {
  minutes:number|null
  complexity:string
  confidence:number|null
  mistake:string
}
export type AttemptInput = Metrics & {mode:'new'|'edit'}
export type Attempt = Metrics & Pick<Entry,'id'|'day'|'status'|'detail'>

function metrics(row?:Entry):Metrics {
  if (!row) return emptyMetrics
  try {
    const { minutes, confidence, complexity, mistake } = JSON.parse(row.detail)
    return { minutes, confidence, complexity, mistake }
  } catch {
    return emptyMetrics
  }
}

export function latestMetrics(entries:Entry[]) {
  const latest = new Map<string,Metrics>()
  for (const row of entries) {
    if (row.kind==='attempt' && row.id===currentAttemptId(row.title)) latest.set(row.title,metrics(row))
  }
  return latest
}

// Stored log revisions include edits. Only archived attempts and the current result count.
export function attemptHistory(study:Study, result:Entry):Attempt[] {
  const rows = study.entries.filter(row=>row.kind==='attempt' && row.title===result.id)
  const solutions = new Map(study.entries.filter(x=>x.kind==='solution').map(x=>[x.id,x.detail]))
  const current = rows.find(row=>row.id===currentAttemptId(result.id))
  const archived = rows.filter(row=>row.id.startsWith('attempt-')).sort((a,b)=>a.id.localeCompare(b.id))
  return [
    ...archived.map(row=>({ id:row.id,day:row.day,status:row.status,
      detail:solutions.get(solutionId(row.id))??'',...metrics(row) })),
    {id:result.id,day:result.day,status:result.status,detail:result.detail,...metrics(current)},
  ]
}

export function firstReviewInterval(confidence?:number|null) {
  if (confidence===5) return '14'
  if (confidence===4) return '7'
  if (confidence===3) return '3'
  return '1'
}
