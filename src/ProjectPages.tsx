import { useEffect, useState } from 'react'
import { Check, Link2 } from 'lucide-react'
import { projects } from './content'
import {Playground,hasDemo} from './Playground'
import { Preview, Repository } from './Work'
import { ProjectWheel } from './ProjectWheel'
import { currentSlug, projectHref } from './routes'


function ProjectIndex(){
  return <main className="wrap portfolio-pages gallery-page" id="content" tabIndex={-1}>
    <ProjectWheel/>
  </main>
}

function CopyLink(){
  const [state,setState]=useState<'idle'|'done'|'fallback'>('idle')
  useEffect(()=>{
    if(state!=='done')return
    const timer=setTimeout(()=>setState('idle'),2400)
    return ()=>clearTimeout(timer)
  },[state])
  if(location.protocol==='file:')return null
  return state==='fallback' ?
    <input className="address" aria-label="Project URL" value={location.href} readOnly autoFocus onFocus={e=>e.currentTarget.select()}/> :
    <button className="copy-project" onClick={async()=>{
      try{await navigator.clipboard.writeText(location.href);setState('done')}
      catch{setState('fallback')}
    }}>{state==='done'?<Check size={16}/>:<Link2 size={16}/>}<span aria-live="polite">{state==='done'?'Link copied':'Copy link'}</span></button>
}

export function ProjectPages(){
  const index=projects.findIndex(p=>p.slug===currentSlug)
  const p=projects[index]
  const next=(index+1)%projects.length
  const previous=(index+projects.length-1)%projects.length
  useEffect(()=>{
    document.title=(p?.title || 'Projects')+' — Hisham'
  },[p])
  if(!currentSlug)return <ProjectIndex/>
  if(!p)return <main className="wrap portfolio-pages" id="content">
    <h1>Project unavailable</h1><a className="text-link" href={projectHref()}>All projects</a>
  </main>
  return <main className="wrap portfolio-pages" id="content" tabIndex={-1}>
    <div className="crumbs">
      <a href={projectHref()}>All projects</a>
      <CopyLink/>
    </div>
    <article className="case">
      <div className="case-hero">
        <div className="case-copy">
          <p className="discipline">{p.type}</p>
          <h1>{p.title}</h1>
          <p>{p.detail}</p>
          <Repository index={index}/>
        </div>
        {hasDemo(p.slug)?<Playground slug={p.slug}/>:<figure><Preview index={index}/>{!p.image&&<figcaption>Concept illustration</figcaption>}</figure>}
      </div>
      <div className="case-notes">
        {p.tech&&<div><h2>Built with</h2>
          <ul className="tools">{p.tech.split(', ').map(t=><li key={t}>{t}</li>)}</ul>
        </div>}
        {p.highlights.map(([heading,text])=><div key={heading}>
          <h2>{heading}</h2><p>{text}</p>
        </div>)}
      </div>
    </article>
    {projects.length>1&&<div className="adjacent" role="navigation" aria-label="More projects">
      <a href={projectHref(projects[previous].slug)}>
        <span>Previous project</span><strong>{projects[previous].name}</strong>
      </a>
      <a href={projectHref(projects[next].slug)}>
        <span>Next project</span><strong>{projects[next].name}</strong>
      </a>
    </div>}
  </main>
}
