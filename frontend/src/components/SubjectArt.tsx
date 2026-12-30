// Decorative subject illustrations. All progress values are rendered as text.
export function SubjectArt({java}:{java:boolean}){
  const id=java?'tree':'database'
  return <svg className="subject-art" aria-hidden="true" viewBox="0 0 192 144" fill="none">
    <defs>
      <linearGradient id={id+'-shade'} x1="0" x2="1" y1="0" y2="1">
        <stop stopColor={java?'#387b67':'#755995'}/>
        <stop offset="1" stopColor={java?'#102e2d':'#291f44'}/>
      </linearGradient>
      <pattern id={id+'-dots'} width="12" height="12" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="1" fill="currentColor" opacity=".24"/>
      </pattern>
    </defs>
    <rect width="192" height="144" rx="22" fill={'url(#'+id+'-dots)'}/>
    {java?<g>
      <path d="M96 23L51 69 23 115M51 69l23 46M96 23l45 46-23 46M141 69l28 46" stroke="currentColor" strokeWidth="1.6" opacity=".88"/>
      {[[96,23,8],[51,69,4],[141,69,12],[23,115,2],[74,115,6],[118,115,10],[169,115,14]].map(([x,y,n])=>
        <g key={n}>
          <circle cx={x} cy={y} r="15" fill={n===8?'currentColor':'url(#tree-shade)'} stroke="currentColor" strokeWidth="1.4"/>
          <text x={x} y={y+4.5} fill={n===8?'#0c2521':'#dbffef'} fontWeight="650" fontSize="12.5" textAnchor="middle">{n}</text>
        </g>)}
    </g>:<g>
      <path d="M52 68H18V41M140 87h33v24M122 31h40V17" stroke="currentColor" opacity=".6" strokeWidth="1.4"/>
      {[[18,41],[173,111],[162,17]].map(([x,y])=><circle key={x} cx={x} cy={y} r="3.8" fill="currentColor"/>)}
      {[91,61,31].map(y=><g key={y} transform={'translate(96 '+y+')'} stroke="currentColor" strokeWidth="1.5">
        <path d="M-47 0v23a47 16 0 0 0 94 0V0Z" fill="url(#database-shade)"/>
        <ellipse rx="47" ry="16" fill={y===31?'#755997':'#251d36'}/>
        <circle cx="28" cy="21" r="2" fill="currentColor"/>
        <path d="M-34 19q10 5 23 6" opacity=".8" strokeLinecap="round"/>
      </g>)}
      <ellipse cx="96" cy="31" rx="34" ry="9" stroke="currentColor" opacity=".45"/>
    </g>}
  </svg>
}
