import {useEffect, useRef, useState, type PointerEvent} from 'react'
import {ArrowUpRight, ChevronLeft, ChevronRight, FileText, ExternalLink} from 'lucide-react'
import {ResearchLab} from './ResearchLab'
import {AcademicArt} from './AcademicArt'
import {SectionTitle} from './Reveal'
import {academicHref, homeHref} from './routes'
import content from './content'

type Collection='research'|'awards'
type Category='awards'|'certificates'
interface Credential {title:string;issuer:string;date:string;url?:string;description?:string;image?:string;file?:string}
type Teaser={title:string;tag:string;art:string;anchor:string;image?:string}
const categories:Category[]=['awards','certificates']
const labels={research:'Research',awards:'Awards',certificates:'Certificates'}
const titles={research:'Research',awards:'Awards & certificates'}
const research=content.research
function entries(key:Category):Credential[]{return content[key]}
const highlights:Record<Collection,Teaser[]>={
  research:research.map(p=>({title:p.title,tag:p.area,image:p.image,art:p.art,anchor:p.id})),
  awards:categories.flatMap(category=>{
    const items=entries(category)
    return items.map((p,i)=>({
      title:p.title,tag:[p.issuer,p.date].filter(Boolean).join(' · '),image:p.image,art:category,anchor:category+'-'+i
    }))
  })
}
const linkable=(url?:string)=>!!url && /^https?:\/\/[^\s]+$/i.test(url)

function Teasers({kind}:{kind:Collection}){
  const [index,setIndex]=useState(0)
  const [backwards,setBackwards]=useState(false)
  const start=useRef<{x:number;y:number}|null>(null)
  const moved=useRef(false)
  const list=highlights[kind]
  const current=list[index]
  if(!current)return null
  function step(by:number){
    setBackwards(by<0)
    setIndex(i=>(i+by+list.length)%list.length)
  }
  function end(e:PointerEvent<HTMLAnchorElement>){
    if(!start.current)return
    const dx=e.clientX-start.current.x,dy=e.clientY-start.current.y
    start.current=null
    if(Math.abs(dx)<32 || Math.abs(dx)<Math.abs(dy))return
    moved.current=true
    step(dx<0?1:-1)
  }
  return <section id={kind} aria-labelledby={kind+'-heading'}>
    <SectionTitle text={titles[kind]} id={kind+'-heading'}/>
    <div className="teasers" role="group" aria-roledescription="carousel" aria-label={titles[kind]} onKeyDown={e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowRight','ArrowLeft'].includes(e.key))return
      e.preventDefault()
      step(e.key==='ArrowRight'?1:-1)
    }}>
      <a className="teaser" href={academicHref(kind,current.anchor)} draggable={false}
        onPointerDown={e=>{
          if(!e.isPrimary||e.button!==0)return
          moved.current=false
          start.current={x:e.clientX,y:e.clientY}
          e.currentTarget.setPointerCapture(e.pointerId)
        }} onPointerUp={end} onPointerCancel={()=>{start.current=null}}
        onClick={e=>{if(moved.current&&e.detail)e.preventDefault();moved.current=false}}>
        <div className="teaser-content" key={index} data-back={backwards}>
          {current.image?<img className="academic-art" src={current.image} alt=""/>:<AcademicArt art={current.art}/>}
          <div className="teaser-label">
            <div><span>{current.tag}</span><h3>{current.title}</h3></div>
            <ArrowUpRight size={21} aria-hidden="true"/>
          </div>
        </div>
      </a>
      <div className="teaser-foot">
        <a className="underlink" href={academicHref(kind)}>{kind==='research'?'All research':'All awards & certificates'}</a>
        {list.length>1&&<div className="teaser-controls">
          <button className="round" aria-label={'Previous '+kind+' item'} onClick={()=>step(-1)}><ChevronLeft size={17}/></button>
          <span aria-live="polite" aria-atomic="true"><span className="sr-only">{current.title}, </span>{index+1} / {list.length}</span>
          <button className="round" aria-label={'Next '+kind+' item'} onClick={()=>step(1)}><ChevronRight size={17}/></button>
        </div>}
      </div>
    </div>
  </section>
}

export function AcademicPreviews(){
  return <><Teasers kind="research"/><Teasers kind="awards"/></>
}

function Papers(){
  return <div className="studies">{!research.length&&<p>No research listed yet.</p>}
    {research.map(p=><article className="study" key={p.id} id={p.id}>
      {p.image?<img className="academic-art" src={p.image} alt={p.title}/>:<ResearchLab art={p.art} id={p.id}/>}
      <div className="study-copy">
        <div className="field">{p.area}</div>
        <h2>{p.title}</h2>
        <p className="question">{p.summary}</p>
        <p>{p.detail}</p>
        <ul aria-label="Methods and data">{p.methods.map(method=><li key={method}>{method}</li>)}</ul>
        {p.file&&<a className="paper-link" href={p.file} download><FileText size={17}/>Download paper</a>}
        {linkable(p.paperUrl)?<a className="paper-link" href={p.paperUrl} target="_blank" rel="noopener noreferrer">
          <FileText size={17}/>Read paper <ExternalLink size={15}/></a>:
          !p.file&&<span className="pending-paper"><FileText size={17}/>Paper link coming soon</span>}
      </div>
    </article>)}
  </div>
}

export const hasHonors=highlights.awards.length>0
function CredentialCard({item,category,index}:{item:Credential;category:Category;index:number}){
  const modal=useRef<HTMLDialogElement>(null)
  const [broken,setBroken]=useState(false)
  const id=category+'-'+index
  const meta=[item.issuer,item.date].filter(Boolean).join(' · ')
  const image=item.image && !broken ? item.image : undefined
  const alt=item.issuer ? item.title+' from '+item.issuer : item.title
  return <article className="credential" id={id} aria-labelledby={id+'-title'}>
    {image&&<button className="cert-thumb" onClick={()=>modal.current?.showModal()}
      aria-haspopup="dialog" aria-label={'View '+item.title+' full size'}>
      <img src={image} alt={alt} loading="lazy" onError={()=>setBroken(true)}/>
    </button>}
    <div className="credential-copy">
      <h3 id={id+'-title'}>{item.title}</h3>
      {meta&&<p className="credential-meta">{meta}</p>}
      {item.description&&<p>{item.description}</p>}
      {(item.file||linkable(item.url))&&<div className="credential-links">
        {item.file&&<a className="paper-link" href={item.file} download aria-label={'Download PDF for '+item.title}>
          <FileText size={16} aria-hidden="true"/>Download PDF</a>}
        {linkable(item.url)&&<a className="paper-link" target="_blank" rel="noopener noreferrer" href={item.url}>
          {category==='awards'?'View award':'View certificate'}<ExternalLink size={15} aria-hidden="true"/></a>}
      </div>}
    </div>
    {image&&<dialog className="certificate" ref={modal} aria-label={item.title}
      onClick={e=>{if(e.target===modal.current)modal.current.close()}}>
      <img src={image} alt={alt} loading="lazy" onError={()=>{modal.current?.close();setBroken(true)}}/>
      <button className="button" onClick={()=>modal.current?.close()}>Close preview</button>
    </dialog>}
  </article>
}

function Recognition(){
  if(!hasHonors)return <p className="empty-honors">No awards or certificates listed yet.</p>
  return <div className="honors">
    {categories.map(category=>{
      const items=entries(category)
      if(!items.length)return null
      return <section id={category} key={category} aria-labelledby={category+'-heading'}>
        <h2 id={category+'-heading'}>{labels[category]}</h2>
        <div className="credential-grid">
          {items.map((item,i)=><CredentialCard key={i} item={item} category={category} index={i}/>)}
        </div>
      </section>
    })}
  </div>
}

export function AcademicPage({kind}:{kind:Collection}){
  useEffect(()=>{document.title=titles[kind]+' — Hisham'},[kind])
  return <main className="academic wrap" id="content" tabIndex={-1}>
    <div className="crumbs"><a href={homeHref(kind==='awards'&&!hasHonors?'home':kind)}>Back to portfolio</a></div>
    <h1>{titles[kind]}</h1>
    {kind==='research'?<Papers/>:<Recognition/>}
  </main>
}
