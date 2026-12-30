import { ArrowUpRight, Play } from 'lucide-react'
import type { SheetItem } from '../sheet'

export function Resources({item}:{item?:SheetItem}){
  if(!item)return null
  return <div className="sheet-links">
    <a target="_blank" rel="noopener noreferrer" href={item.url}>
      {item.lesson?'Lesson':item.premium?'TUF+':'Practice'}<ArrowUpRight size={14}/>
    </a>
    {item.leetcode&&<a target="_blank" rel="noopener noreferrer" href={item.leetcode}>LeetCode<ArrowUpRight size={14}/></a>}
    {item.video&&<a target="_blank" rel="noopener noreferrer" href={item.video}><Play size={12}/>Video</a>}
  </div>
}
