import {useId,useState} from 'react'
import {AcademicArt} from './AcademicArt'
import './lab.css'

// These examples use fabricated values and geometric drawings only.
const leads=['I','II','III','aVR','aVL','aVF','V1','V2','V3','V4','V5','V6']
const shape=[[.65,.18],[1,.21],[.45,.34],[-.85,-.23],[.27,.15],[.73,.22],[.19,.84],[.36,.72],[.63,.57],[.88,.31],[.79,.16],[.71,.12]]
function Signal(){
  const [index,setIndex]=useState(1)
  const [r,s]=shape[index]
  const beat=' c18 0 13 '+(-18*r)+' 27 0 l10 0 5 '+(7*r)+' 6 '+(-84*r)+' 7 '+(77*r+78*s)+' 7 '+(-78*s)+' h10 q17 '+(-40*r)+' 36 0 h12'
  return <div className="lab signal">
    <label className="flexline">ECG lead
      <select aria-label="ECG lead" value={index} onChange={e=>setIndex(Number(e.target.value))}>
        {leads.map((name,i)=><option key={name} value={i}>Lead {name}</option>)}
      </select>
    </label>
    <svg viewBox="0 0 360 182" role="img" aria-label={'Synthetic waveform for lead '+leads[index]}>
      <path key={index} d={'M0 91'+beat.repeat(3)} pathLength="1" stroke="#f9e4a9" strokeWidth="2.5" fill="none" strokeLinejoin="round"/>
    </svg>
    <span>Choose a lead to change the signal view.</span>
  </div>
}

const objects=[[72,64,35],[167,117,-34],[283,66,15],[44,174,-23],[252,184,35],[370,148,-56],[174,6,28]]
function Overlay(){
  const [position,setPosition]=useState(48)
  const clip=useId()
  return <div className="lab overlay">
    <div className="flexline"><span>Illustration</span><span>Mask</span></div>
    <svg viewBox="0 0 360 200" aria-hidden="true">
      <clipPath id={clip}><rect x={position*3.6} width="360" height="200"/></clipPath>
      <rect width="360" height="200" fill="#fee3be"/>
      {Array.from({length:240},(_,i)=><circle key={i} cx={i*71.23%360} cy={i*i*8.4%200} r={1+i%4} fill="#aa4c181e"/>)}
      {objects.map(([x,y,a],i)=><g key={i} transform={'translate('+x+' '+y+') rotate('+a+')'}>
        <ellipse rx="46" ry="28" fill="#f4b674" strokeWidth="3" stroke="#a44318"/>
        <ellipse rx="40" ry="22" fill="#ffe3b1" stroke="#a44318"/>
        {Array.from({length:27},(_,j)=><circle key={j} r={2+j%5} fill="#a4431880" cx={Math.cos(j*7)*j} cy={Math.sin(j*4)*13}/>)}
      </g>)}
      <g clipPath={'url(#'+clip+')'}>
        <rect width="360" height="200" fill="#2e1810" opacity=".85"/>
        {objects.map(([x,y,a],i)=><ellipse key={i} transform={'translate('+x+' '+y+') rotate('+a+')'} rx="46" ry="28" fill="#ffa35d" stroke="#ffe4b1" strokeWidth="2"/>)}
      </g>
      <path d={'M'+(position*3.6)+' 0v200'} stroke="white" strokeWidth="2"/>
    </svg>
    <input type="range" min="0" max="100" value={position} aria-label="Compare illustration and segmentation mask"
      aria-valuetext={position+'% illustration'} onChange={e=>setPosition(e.target.valueAsNumber)}/>
    <span>Slide to reveal the object boundaries.</span>
  </div>
}

const values=[['Age',30,23],['BMI',19,32],['Glucose',38,30],['Other',13,15]] as const
function Factors(){
  const [model,setModel]=useState<1|2>(1)
  return <div className="lab factors">
    <div className="models">{(['XGBoost','Neural network'] as const).map((name,i)=>
      <button key={name} aria-pressed={i+1===model} onClick={()=>setModel(i===0?1:2)}>{name}</button>)}</div>
    <div aria-live="polite">{values.map(row=><div className="factor" key={row[0]}>
      {row[0]}<div><i style={{width:row[model]*2.5+'%'}}/></div>{row[model]}%
    </div>)}</div>
    <span>Example share of feature importance</span>
  </div>
}
const studies:Record<string,()=>React.JSX.Element>={'da-mamba':Signal,dt4peis:Overlay,diabetes:Factors}
export function ResearchLab({id,art}:{id:string;art:string}){
  const Lab=studies[id]
  if(!Lab)return <AcademicArt art={art}/>
  return <figure className="study-figure">
    <Lab/>
    <figcaption>Illustrative demo only · {id==='dt4peis'?'Hand-drawn sample':'Synthetic data'}</figcaption>
  </figure>
}