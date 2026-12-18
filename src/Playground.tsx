import {useRef,useState,useEffect} from 'react'
import {Check, Minus, Plus, RotateCcw, ShoppingBag, GripVertical} from 'lucide-react'
import {Burger} from './FoodArt'
import './playground.css'

function Cart(){
  const [qty,setQty]=useState(0)
  return <div className="cart-demo">
    <div className="flexline"><b>Fresh orders</b><span><ShoppingBag size={17}/> {qty}</span></div>
    <svg viewBox="0 -3 138 106" aria-hidden="true" key={qty}><Burger/></svg>
    <div className="flexline"><strong>Classic cheeseburger</strong><b>৳350</b></div>
    <div className="flexline checkout">
      <div aria-live="polite">Subtotal <b>৳{(350*qty).toLocaleString('en-US')}</b></div>
      <div className="counter">
        <button aria-label="Remove burger" disabled={!qty} onClick={()=>setQty(q=>q-1)}><Minus size={17}/></button>
        {qty>0&&<b>{qty}</b>}
        <button aria-label="Add burger" onClick={()=>setQty(q=>q+1)}>{!qty&&'Add to cart'}<Plus size={17}/></button>
      </div>
    </div>
  </div>
}

const lanes=['Backlog','In progress','Done']
const tasks=['Add search','Test cart','Build API','Design menu']
function Board(){
  const [columns,setColumns]=useState([0,0,1,2])
  const [picked,pick]=useState<number|null>(null)
  const [over,setOver]=useState(-1)
  const [status,announce]=useState('')
  const drag=useRef<{x:number;y:number;active:boolean}|null>(null)
  const skip=useRef(false)
  function drop(i:number,c:number){
    if(c>=0){
      setColumns(list=>list.map((v,k)=>i===k?c:v))
      announce(tasks[i]+' moved to '+lanes[c])
    }
    pick(null);setOver(-1)
  }
  function destination(x:number,y:number){
    const lane=document.elementFromPoint(x,y)?.closest<HTMLElement>('[data-lane]')
    return lane?Number(lane.dataset.lane):-1
  }
  return <div className="kanban">
    <div className="lanes">{lanes.map((name,c)=>
      <div key={name} data-lane={c} data-over={over===c} onClick={()=>{if(picked!==null)drop(picked,c)}}>
        <button className="lane-name" disabled={picked===null} aria-label={picked===null?name:'Move to '+name}>{name}</button>
        {tasks.map((name,i)=>columns[i]===c&&<button className="task" aria-pressed={picked===i} key={i}
          onClick={e=>{
            e.stopPropagation()
            if(skip.current&&e.detail){skip.current=false;return}
            pick(picked===i?null:i)
          }}
          onPointerDown={e=>{
            if(!e.isPrimary||e.button)return
            skip.current=false
            drag.current={x:e.clientX,y:e.clientY,active:false}
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={e=>{
            const d=drag.current
            if(!d||!e.isPrimary)return
            const dx=e.clientX-d.x,dy=e.clientY-d.y
            if(!d.active && Math.hypot(dx,dy)<6)return
            d.active=true
            e.currentTarget.style.translate=dx+'px '+dy+'px'
            e.currentTarget.classList.add('lifted')
            pick(i)
            setOver(destination(e.clientX,e.clientY))
          }}
          onLostPointerCapture={e=>{
            if(!drag.current)return
            drag.current=null;setOver(-1);pick(null)
            e.currentTarget.classList.remove('lifted')
            e.currentTarget.style.translate=''
          }}
          onPointerUp={e=>{
            if(drag.current?.active){
              skip.current=true
              drop(i,destination(e.clientX,e.clientY))
              e.currentTarget.classList.remove('lifted')
              e.currentTarget.style.translate=''
            }
            drag.current=null
          }}><GripVertical size={16}/>{name}</button>)}
      </div>)}</div>
    <div aria-live="polite">{picked===null?status||'Drag a task, or tap it and choose a column.':'Choose a column for “'+tasks[picked]+'”.'}</div>
  </div>
}

// Rotated points on a torus, projected with a perspective camera.
function Aura(){
  const [angles,rotate]=useState([.58,.32])
  const start=useRef<number[]|null>(null)
  const [x,y]=angles
  const lines=Array.from({length:52},(_,i)=>{
    const u=i*Math.PI/26
    const path=Array.from({length:49},(_,k)=>{
      const v=k*Math.PI/24
      const radius=1+.43*Math.cos(v)
      const a=radius*Math.cos(u), b=radius*Math.sin(u), c=.43*Math.sin(v)+.15*Math.sin(3*u)
      const h=b*Math.cos(x)-c*Math.sin(x), z=b*Math.sin(x)+c*Math.cos(x)
      const scale=104/(1+(z*Math.cos(y)-a*Math.sin(y))*.16)
      return (200+scale*(a*Math.cos(y)+z*Math.sin(y))).toFixed(1)+','+(170+h*scale).toFixed(1)
    })
    return <polyline key={i} points={path.join(' ')}/>
  })
  return <div className="aura">
    <svg className="shape" viewBox="0 0 400 340" fill="none" stroke="currentColor" strokeWidth="1.6" role="img" aria-label="Wireframe torus"
      onPointerDown={e=>{if(e.isPrimary){start.current=[e.clientX,e.clientY,x,y];e.currentTarget.setPointerCapture(e.pointerId)}}}
      onPointerMove={e=>{
        const s=start.current
        if(s&&e.isPrimary)rotate([s[2]+(e.clientY-s[1])*.014,s[3]+(e.clientX-s[0])*.014])
      }} onLostPointerCapture={()=>{start.current=null}}>{lines}</svg>
    <div className="flexline"><label>Rotate<input aria-label="Rotate shape" type="range" min={-180} max={180}
      value={Math.round(Math.atan2(Math.sin(y),Math.cos(y))*180/Math.PI)} onChange={e=>rotate([x,e.target.valueAsNumber*Math.PI/180])}/></label>
    <button aria-label="Reset angle" onClick={()=>rotate([.58,.32])}><RotateCcw size={18}/></button></div>
  </div>
}

function Pulse(){
  const [count,setCount]=useState(0)
  const [until,setUntil]=useState(0)
  const [now,setNow]=useState(0)
  useEffect(()=>{
    if(!until)return
    const timer=setInterval(()=>{
      const time=Date.now()
      setNow(time)
      if(time>=until){setUntil(0);setCount(0)}
    },250)
    return ()=>clearInterval(timer)
  },[until])
  function send(){
    const time=Date.now()
    if(time>=until){setNow(time);setUntil(time+10000);setCount(1)}
    else setCount(n=>n+1)
  }
  return <div className="pulse-demo">
    <div className="flexline"><code>GET /orders</code><span>{until?'Reset in '+Math.ceil((until-now)/1000)+'s':'5 requests / 10s'}</span></div>
    <div className="response" aria-live="polite" data-limited={count>5}>{count>5?'429 Too Many Requests':count?'200 OK':'Ready'}</div>
    <div className="quota">{[1,2,3,4,5].map(i=><i key={i} data-used={i<=count}/>)}</div>
    <div className="flexline"><span>{Math.max(5-count,0)} remaining</span><button onClick={send}>Send request</button></div>
  </div>
}

const colors=['#49347e','#16483f','#9d3a18','#171717']
function Verve(){
  const [tone,setTone]=useState(0)
  const [rounded,setRounded]=useState(true)
  const [enabled,setEnabled]=useState(true)
  return <div className="verve">
    <div className="sample" style={{color:colors[tone],borderRadius:rounded?24:4}}>
      <strong>Weekly digest</strong>
      <div className="flexline"><span>{enabled?'Subscribed':'Unsubscribed'}</span>
        <button style={{background:colors[tone],borderRadius:rounded?40:4}} onClick={()=>setEnabled(!enabled)}>{enabled?'Unsubscribe':'Subscribe'}</button></div>
    </div>
    <div className="flexline"><div className="swatches">{colors.map((c,i)=><button key={c} aria-pressed={tone===i}
      aria-label={['Violet','Emerald','Rust','Black'][i]} onClick={()=>setTone(i)} style={{background:c}}>{tone===i&&<Check size={16}/>}</button>)}</div>
    <label><input type="checkbox" checked={rounded} onChange={()=>setRounded(!rounded)}/> Rounded</label></div>
  </div>
}

const demos:Record<string,[()=>React.JSX.Element,string]>={
  'food-delivery':[Cart,'Sample cart · No payment or order'],
  omniflow:[Board,'Local board · Changes reset on reload'],
  aura:[Aura,'Drag the shape to explore it from any angle.'],
  pulse:[Pulse,'Rate limit simulation · Try six requests in ten seconds.'],
  verve:[Verve,'Style preview · Changes stay on this page']
}
export const hasDemo=(slug:string)=>Object.hasOwn(demos,slug)
export function Playground({slug}:{slug:string}){
  const [Demo,caption]=demos[slug]
  return <figure className="playground"><Demo/><figcaption>{caption}</figcaption></figure>
}