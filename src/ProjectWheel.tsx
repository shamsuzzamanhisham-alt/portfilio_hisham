import { useImperativeHandle, type Ref, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { projects } from './content'
import { Preview, ProjectDialog } from './Work'
import { groupRings, geometry } from './rings.mjs'

const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const vars=(obj:Record<string,string>)=>obj as CSSProperties
type Drag={id:number,x:number,y:number,angle:number,cx:number,cy:number,width:number,swipe:boolean,moved:boolean,time:number,speed:number}

export type ProjectBrowser={show:(name:string)=>void}
export function ProjectWheel({ref,embedded=false}:{ref?:Ref<ProjectBrowser>,embedded?:boolean}){
  const Title=embedded?'h2':'h1'
  const items=projects.map((_,i)=>i)
  const rings:number[][]=groupRings(items)
  const [still,setStill]=useState(reduced.matches)
  const [night,setNight]=useState(false)
  const [peek,setPeek]=useState<number|null>(null)
  const [lastPeek,setLastPeek]=useState<number|null>(null)
  useEffect(()=>{
    if(peek!==null){setLastPeek(peek);return}
    const timer=setTimeout(()=>setLastPeek(null),165)
    return ()=>clearTimeout(timer)
  },[peek])
  const [selected,setSelected]=useState<number|null>(null)
  const [dragging,setDragging]=useState(false)
  const dialog=useRef<HTMLDialogElement>(null)
  const board=useRef<HTMLDivElement>(null)
  const drag=useRef<Drag|null>(null)
  const rotation=useRef(0)
  const spin=useRef(0)
  const origin=useRef<DOMRect|null>(null)
  function stopSpin(){
    cancelAnimationFrame(spin.current)
    spin.current=0
  }
  function setAngle(change:number){
    rotation.current=(rotation.current+change)%360
    board.current?.style.setProperty('--twist',rotation.current+'deg')
  }
  function coast(speed:number){
    stopSpin()
    let last=performance.now()
    const step=(now:number)=>{
      const dt=Math.min(48,Math.max(0,now-last))
      last=now
      const decay=Math.exp(-dt/295)
      setAngle(speed*295*(1-decay))
      speed*=decay
      spin.current=Math.abs(speed)>.006?requestAnimationFrame(step):0
    }
    spin.current=requestAnimationFrame(step)
  }
  const ignore=useRef(false)
  const lastHover=useRef<number|null>(null)
  const [visible,setVisible]=useState(!embedded)
  useEffect(()=>{
    if(!board.current || !('IntersectionObserver' in window)){setVisible(true);return}
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting))
    observer.observe(board.current)
    return ()=>observer.disconnect()
  },[])
  useImperativeHandle(ref,()=>({show(name){
    const index=projects.findIndex(p=>p.name===name)
    if(index>=0){show(index);setNight(false)}
  }}))
  const halted=!visible || still || peek!==null || selected!==null || dragging
  useEffect(()=>{
    if(halted)stopSpin()
    return stopSpin
  },[!visible || still || peek!==null || selected!==null])
  const preview=peek??lastPeek
  const active=selected??items[0]
  const position=items.indexOf(active)

  useEffect(()=>{
    const adjust=()=>setStill(reduced.matches)
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')setPeek(null)}
    reduced.addEventListener('change',adjust)
    window.addEventListener('keydown',escape)
    return ()=>{
      reduced.removeEventListener('change',adjust)
      window.removeEventListener('keydown',escape)
    }
  },[])
  useEffect(()=>{
    if(selected!==null && dialog.current){
      if(!dialog.current.open){
        const modal=dialog.current
        const from=origin.current
        modal.showModal()
        if(from && from.bottom>0 && from.top<innerHeight && !reduced.matches){
          const dx=from.left+from.width/2-innerWidth/2
          const dy=from.top+from.height/2-innerHeight/2
          modal.animate([
            {translate:dx+'px '+dy+'px',scale:String(from.width/modal.offsetWidth),opacity:.35},
            {translate:'0px 0px',scale:'1',opacity:1}
          ],{duration:420,easing:'cubic-bezier(.2,.82,.2,1)'})
        }
      }
      dialog.current.scrollTop=0
    }
  },[selected])
  function side(index:number){
    const stage=board.current!
    const frame=stage.getBoundingClientRect()
    const tile=stage.querySelectorAll(".orbit-card")[index].getBoundingClientRect()
    origin.current=tile
    setNight(tile.x+tile.width/2<frame.x+frame.width/2)
  }
  function show(index:number){
    side(index)
    setPeek(null)
    lastHover.current=index
    setSelected(index)
  }
  function choose(n:number){
    if(!dialog.current?.classList.contains('closing'))show(items[(n+items.length)%items.length])
  }
  function begin(e:PointerEvent<HTMLDivElement>){
    if(e.button!==0 || !e.isPrimary || (e.target as Element).closest('.ring-center'))return
    stopSpin()
    ignore.current=false
    const r=e.currentTarget.getBoundingClientRect()
    const cx=r.left+r.width/2,cy=r.top+r.height/2
    drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,angle:Math.atan2(e.clientY-cy,e.clientX-cx),
      cx,cy,width:r.width,swipe:e.pointerType==='touch',moved:false,time:e.timeStamp,speed:0}
    setDragging(true)
  }
  function move(e:PointerEvent<HTMLDivElement>){
    const g=drag.current
    if(!g || g.id!==e.pointerId)return
    const dx=e.clientX-g.x,dy=e.clientY-g.y
    if(!g.moved){
      if(Math.hypot(dx,dy)<6)return
      g.moved=true
      ignore.current=true
      setPeek(null)
      e.currentTarget.setPointerCapture(e.pointerId)
      g.swipe ||= Math.abs(dx)>1.5*Math.abs(dy) && Math.abs(g.y-g.cy)<g.width*.16
    }
    const angle=Math.atan2(e.clientY-g.cy,e.clientX-g.cx)
    const turn=angle-g.angle
    const delta=g.swipe ? dx/g.width*180 : Math.hypot(e.clientX-g.cx,e.clientY-g.cy)>g.width*.08 ?
      Math.atan2(Math.sin(turn),Math.cos(turn))*180/Math.PI : 0
    const dt=Math.max(8,e.timeStamp-g.time)
    g.speed=Math.max(-.52,Math.min(.52,g.speed*.48+delta/dt*.52))
    g.time=e.timeStamp
    setAngle(delta)
    g.angle=angle
    g.x=e.clientX
    g.y=e.clientY

  }
  function end(e:PointerEvent<HTMLDivElement>){
    if(drag.current?.id!==e.pointerId)return
    const g=drag.current
    if(g.moved && !still && e.type==='pointerup' && e.timeStamp-g.time<100)coast(g.speed)
    drag.current=null
    setDragging(false)
  }
  if(!rings.length)return <Title id="work-title">Projects</Title>
  const {card,radii}=geometry(rings)
  const compact=rings.length>1
  return <>
    <Sky/>
    <div className="gallery-layout" data-rings={rings.length}>
      <div className="orbit-stage" ref={board} data-paused={halted} data-compact={compact}
        style={vars({'--card':card+'cqw','--inner':radii[0]+'cqw'})}
        onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
        onPointerLeave={e=>{if(!drag.current?.moved)end(e)}}
        onLostPointerCapture={e=>{if(e.currentTarget===e.target)end(e)}}
        onKeyDown={e=>{
          if(e.altKey || e.ctrlKey || e.metaKey)return
          const keys=['ArrowLeft','ArrowUp','ArrowRight','ArrowDown']
          if(!keys.includes(e.key))return
          e.preventDefault()
          const buttons=Array.from(board.current!.querySelectorAll<HTMLButtonElement>('.orbit-card'))
          const start=buttons.indexOf(e.target as HTMLButtonElement)
          const dest=start<0 ? 0 : (start+(keys.indexOf(e.key)<2?-1:1)+items.length)%items.length
          buttons[dest].focus({preventScroll:true})
        }}>
        <div className="ring-center">
          <Title id="work-title">Projects</Title>
        </div>
        {rings.map((ring,r)=><div className="orbit" role="group" aria-label={'Project ring '+(r+1)} key={r}
          style={vars({'--radius':radii[r]+'cqw','--period':(56+24*r)+'s'})}>
          {ring.map((i,n)=>{
            const p=projects[i]
            const start=360*(n+(r%2)*.5)/ring.length-90
            return <button key={p.slug} className="orbit-card" aria-haspopup="dialog" aria-label={'Preview '+p.title}
              style={vars({'--start':start+'deg'})}
              onPointerMove={e=>{
                if(e.pointerType!=='mouse'||e.buttons||selected!==null)return
                if(!still){
                  const el=e.currentTarget, rect=el.getBoundingClientRect()
                  el.style.setProperty('--pull-x',((e.clientX-rect.left)/rect.width-.5)*14+'px')
                  el.style.setProperty('--pull-y',((e.clientY-rect.top)/rect.height-.5)*12+'px')
                }
                if(lastHover.current!==i){
                  lastHover.current=i
                  side(i)
                  setPeek(i)
                }
              }}
              onPointerLeave={e=>{
                e.currentTarget.style.removeProperty('--pull-x')
                e.currentTarget.style.removeProperty('--pull-y')
                lastHover.current=null;setPeek(v=>v===i?null:v)}}
              onFocus={e=>{if(e.currentTarget.matches(':focus-visible')&&!dialog.current?.open && selected===null){side(i);setPeek(i)}}}
              onBlur={()=>setPeek(v=>v===i?null:v)}
              onClick={e=>{if(!ignore.current||!e.detail)show(i)}}>
              <Tile index={i} night/>
              <Tile index={i}/>
            </button>
          })}
        </div>)}
        {preview!==null && selected===null && <div className="ring-peek" data-night={night} data-leaving={peek===null} key={preview} aria-hidden="true">
          <Preview index={preview} night={night}/>
          <span>{projects[preview].type}</span>
          <strong>{projects[preview].title}</strong>
        </div>}
      </div>
    </div>
    <ProjectDialog night={night} dialog={dialog} index={active} position={position} total={items.length} choose={choose}
      onClose={()=>{setSelected(null);setPeek(null)}}/>
  </>
}

function Tile({index,night=false}:{index:number,night?:boolean}){
  return <span className={'orbit-tile '+(night?'night':'day')} aria-hidden="true">
    <Preview index={index} night={night}/>
    <span className="orbit-name">{projects[index].name}<ArrowUpRight size={15}/></span>
  </span>
}

function Sky(){
  return <div className="sky" aria-hidden="true">
    <div className="stars">
      {Array.from({length:48},(_,i)=><i key={i} style={{
        left:((i*61.8+3)%98)+'%',top:((i*i*7.7+31*i+5)%97)+'%',opacity:.18+(i%5)*.1
      }}/>)}
    </div>
  </div>
}
