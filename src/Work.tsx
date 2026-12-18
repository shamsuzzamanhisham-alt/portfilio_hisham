import { ChevronLeft, ChevronRight, Github, X } from 'lucide-react'
import { FoodArt } from './FoodArt'

import { projects } from './content'
import {hasDemo} from './Playground'
import { projectHref } from './routes'

export function Preview({index,night=false,item=projects[index]}:{index:number,night?:boolean,item?:typeof projects[number]}){
  if(item.image)return <img className="preview" src={item.image} alt=""/>
  const artwork=['food-delivery','omniflow','aura','pulse','verve'].indexOf(item.slug)
  if(artwork===0) return <FoodArt night={night}/>
  if(artwork<0)return <svg className="preview" viewBox="0 0 320 204" aria-hidden="true">
    <rect width="320" height="204" fill={index%2?'#242424':'#dedede'}/>
    <text x="160" y="129" fontFamily="Fraunces, Georgia" fontWeight="600" fontSize="80" textAnchor="middle"
      fill={index%2?'#fff':'#111'}>{item.name.split(/\s+/).slice(0,2).map((s:string)=>s[0]).join('')}</text>
  </svg>
  const i=artwork-1
  const c = (night ? ['#282b32','#3a2724','#0c2b23','#31294b'] : ['#e0e1e4','#F6D8BB','#ccebdc','#E5DEFA'])[i]
  const paper=night?'#19191c':'#fff',ink=night?'#faf9f5':'#17171a'
  return <svg className="preview" style={{background:c}} fill={ink} viewBox="0 0 320 204" aria-hidden="true">
    <rect width="320" height="204" fill={c}/>
    {i===0 ? <g transform="translate(30 22)">
      <rect width="260" height="160" fill={paper} rx="11"/>
      <circle cx="17" cy="17" r="6" fill={ink}/><text x="29" y="21" fontSize="12" fontWeight="800">OmniFlow</text>
      {['Backlog','In progress','Done'].map((s,k)=><g key={s} transform={'translate('+(10+k*81)+' 34)'}>
        <rect width="78" height="115" fill={night?"#29292c":"#f0f0f0"} rx="5"/>
        <text x="7" y="14" fontSize="9" fontWeight="700">{s}</text>
        {[0,1].map(t=><g key={t} transform={'translate(5 '+(22+t*45)+')'}>
          <rect width="68" height="40" fill={night?"#38383b":paper} rx="4"/><rect width="19" height="5" rx="2" x="5" y="6" fill={['#F19E75','#929292','#7ABAA3'][k]}/>
          <path d="M6 18h51M6 24h36" stroke={night?"#747474":"#bebebe"} strokeWidth="3"/><circle r="4" cx="58" cy="32" fill="#777777"/></g>)}
      </g>)}
    </g>:i===1 ? <g transform="translate(160 102) rotate(-28)">
      {Array.from({length:32},(_,n)=><ellipse key={n} rx="97" ry="42" fill="none" stroke={night?"#f1a671":"#973E19"} strokeWidth="2" transform={'rotate('+n*5.625+') translate('+Math.sin(n/5)*22+' 0)'}/>)}
    </g>:i===2?<g fill={night?"#B6F2CB":"#164631"}><text x="24" y="42" fontSize="20" fontWeight="700">Pulse</text>
      <text x="213" y="41" fontSize="13" fontFamily="monospace">200 OK</text>
      {[0,1,2,3].map(k=><path key={k} stroke={night?"#316159":"#a0cbb1"} d={'M24 '+(75+k*30)+'h272'}/>)}
      <path d="M24 126H60L75 111L84 138L100 63L123 151L136 116L149 126H170L185 98L199 139L211 86L227 135L240 119L253 126H296" stroke={night?"#99F4BD":"#155434"} fill="none" strokeWidth="5" strokeLinejoin="round"/>
    </g>:<g transform="translate(37 29)"><rect width="246" height="146" rx="14" fill={paper}/>
      <text x="19" y="42" fontFamily="Fraunces" fontSize="29" fontWeight="600">Verve</text>
      {['#312750','#9378E8','#f4b49c','#badbce'].map((x,k)=><rect key={x} x={18+54*k} y="58" width="49" height="37" fill={x} rx="7"/>)}
      <rect x="18" y="106" width="97" height="25" rx="12" fill={night?"#bba5fa":"#312750"}/><rect x="174" y="106" width="54" height="25" rx="12" fill="#9378e8"/><circle cx="215" cy="118.5" r="9" fill="white"/></g>}
  </svg>
}


export function Repository({index}:{index:number}){
  const p=projects[index]
  return p.repo ? <a className="git-link" href={p.repo} target="_blank" rel="noopener noreferrer" aria-label={'View '+p.name+' repository on GitHub'}>
    <Github size={18}/>View repository
  </a> : <span className="repo-pending"><Github size={17} aria-hidden="true"/>Repository coming soon</span>
}

const count = projects.length
const short = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export function ProjectDialog({dialog,index,choose,suppress,position=index,total=count,onClose,night=false}:{
  dialog:{current:HTMLDialogElement|null},index:number,choose:(n:number)=>void,
  suppress?:{current:boolean},position?:number,total?:number,onClose?:()=>void,night?:boolean
}){
  const p=projects[index]
  function close(){
    const el=dialog.current!
    if (el.classList.contains('closing')) return
    if (short()) { el.close();return }
    el.classList.add('closing')
    const anim=el.getAnimations().find(a=>(a as CSSAnimation).animationName==='pop-out')
    const finish=()=>{el.close();el.classList.remove('closing')}
    if(anim) void anim.finished.then(finish,finish)
    else finish()
  }
  return <dialog data-night={night} ref={dialog} onClose={onClose} onKeyDown={e=>{
      if(!onClose || e.altKey || e.ctrlKey || e.metaKey)return
      if(e.key==="ArrowLeft" || e.key==="ArrowRight"){e.preventDefault();choose(position+(e.key==="ArrowRight"?1:-1))}
    }} aria-labelledby="project-name" onCancel={e=>{e.preventDefault();close()}}
      onPointerDownCapture={()=>{if(suppress)suppress.current=false}}
      onClickCapture={e=>{
        // A tap may dispatch its click at the newly opened dialog.
        if(suppress?.current && e.detail!==0){e.preventDefault();e.stopPropagation();suppress.current=false}
      }}
      onClick={e=>{if(e.target===dialog.current)close()}}>
      <div className="detail">
        <button type="button" className="close" aria-label="Close project" onClick={close}><X/></button>
        <div key={index} className="story" aria-live="polite">
          <a className="demo-cover" href={projectHref(p.slug)} aria-label={'Open '+p.name} tabIndex={-1}><Preview index={index} night={night}/></a>
          <div className="info"><span className="type">{p.type}{!p.image&&' · Concept illustration'}</span>
            <h3 id="project-name">{p.title}</h3><p>{p.detail}</p>
            <ul className="tools" aria-label="Built with">{p.tech.split(', ').map(t=><li key={t}>{t}</li>)}</ul>
            <Repository index={index}/>
          </div>
        </div>
        <div className="modal-nav">
          <a className="button full-project" href={projectHref(p.slug)}>{hasDemo(p.slug)?'Try demo':'View project'}</a>
          {total>1 && <>
          <button className="round" onClick={()=>choose(position-1)} aria-label="Previous project"><ChevronLeft/></button>
          <span>{position+1} / {total}</span>
          <button className="round" onClick={()=>choose(position+1)} aria-label="Next project"><ChevronRight/></button>
          </>}
        </div>
      </div>
    </dialog>
}
