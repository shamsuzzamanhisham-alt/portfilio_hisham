import {useId} from 'react'

const range=(n:number)=>Array.from({length:n},(_,i)=>i)
const circles=range(28)
const palette:Record<string,[string,string,string]>={
  signal:['#123d36','#88e3bc','#f8e4a9'],
  vision:['#ffdfb8','#a44318','#f7864f'],
  data:['#302444','#ceb7fc','#ffd0af'],
  awards:['#f2dfb9','#795325','#b58040'],
  certificates:['#dae9de','#234e48','#5b8377']
}

function crest(x:number,y:number,scale=1){
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    {circles.map(i=><ellipse key={i} rx="35" ry="13" transform={'rotate('+i*180/28+')'}/>)}
    <circle r="22" fill="var(--stock)" strokeWidth="2"/>
    <path d="M0 -14 4 -4 14 0 4 4 0 14 -4 4 -14 0 -4 -4Z" fill="currentColor"/>
  </g>
}

// Decorative illustrations only. These are not recorded signals or study results.
export function AcademicArt({art}:{art:string}){
  const [bg,ink,accent]=palette[art]||palette.data
  const id=useId()
  return <svg className="academic-art" viewBox="0 0 560 240" aria-hidden="true"
    style={{'--stock':bg,color:ink,background:bg} as React.CSSProperties} fill="none" stroke="currentColor">
    <defs><pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse">
      <circle cx="8" cy="8" r=".95" fill="currentColor" stroke="none"/>
    </pattern></defs>
    <rect width="560" height="240" fill={'url(#'+id+')'} opacity=".27" stroke="none"/>
    {art==='signal'?<g strokeLinejoin="round">
      {range(22).map(i=><path key={i} opacity={.18+i*.025} transform={'translate('+((i-11)*2)+' '+(i-11)*3+')'}
        d="M-38 124H62Q80 124 86 112T99 110Q110 124 118 124H155L168 141L194 48L213 183L230 124H252Q266 124 279 99T302 105Q312 124 337 124H377L389 136L408 86L422 156L434 124H600"/>)}
      <path d="M0 124H62Q80 124 86 112T99 110Q110 124 118 124H155L168 141L194 48L213 183L230 124H252Q266 124 279 99T302 105Q312 124 337 124H377L389 136L408 86L422 156L434 124H560" stroke={accent} strokeWidth="3"/>
      <circle cx="194" cy="48" r="5" fill={accent} stroke="none"/>
    </g>:art==='vision'?<g>
      {[[87,81,1.04],[294,131,1.42],[482,27,.9],[466,205,.86],[115,240,.7]].map(([x,y,s],i)=>
        <g key={i} transform={`translate(${x} ${y}) scale(${s}) rotate(${i%2?28:-31})`}>
          {range(18).map(j=><ellipse key={j} rx={76-j*2} ry={48-j*1.24} transform={'rotate('+j*2+')'} opacity=".65" stroke={j%3?accent:ink}/>)}
          <ellipse rx="28" ry="18" fill={ink} transform="rotate(27)"/>
          <circle cx="8" cy="5" r="8" stroke={bg}/>
        </g>)}
      <path d="M193 74V45H222M338 45H367V74M193 165V194H222M338 194H367V165" strokeWidth="3"/>
    </g>:art==='awards'||art==='certificates'?<>
      {range(18).map(i=><path key={i} d={`M-10 ${33+i*8}Q130 ${250-i*7} 280 120T570 ${207-i*8}`} opacity=".38" stroke={accent}/>)}
      {art==='awards'?<>
        <path d="M226 0L252 70H308L334 0M248 0L267 51M312 0L293 51" strokeWidth="4"/>
        <circle cx="280" cy="133" r="85" fill={bg} strokeWidth="2"/>
        {crest(280,133,2.23)}
      </>:<g transform="rotate(-7 280 120)">
        <rect x="171" y="43" width="218" height="154" rx="4" fill={bg} strokeWidth="2"/>
        <rect x="180" y="52" width="200" height="136" rx="1"/>
        <path d="M241 83H319M208 111H352M208 126H325M208 141H307M208 167H250" strokeWidth="3"/>
        {crest(349,160,.95)}
      </g>}
    </>:<g>
      {range(19).map(i=><path d={`M15 ${217-i*3} C225 ${217-i*5} 270 ${36+i*6} 545 ${36+i*2}`} key={i} opacity=".38"/>)}
      {range(96).map(i=>{
        const x=35+((i*107)%490), y=192-x*.25+Math.sin(i*21)*36+Math.cos(i*15)*22
        return <circle key={i} cx={x} cy={y} r={2+i%5} fill={i%4===1?accent:ink} stroke="none" opacity={.38+(i%7)*.1}/>
      })}
    </g>}
  </svg>
}
