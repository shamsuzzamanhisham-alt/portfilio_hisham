import { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUp, Check, ChevronDown, Copy, Download, Github, GraduationCap, Layers, Mail, Menu, Phone, X } from 'lucide-react'
import { ProjectWheel, type ProjectBrowser } from './ProjectWheel'
import content from './content'
import { github } from './catalog.mjs'
import { ProjectPages } from './ProjectPages'
import { isProjects, isHome, academicPage, academicHref, homeHref } from './routes'
import {QuickFind} from './QuickFind'
import { AcademicPage, AcademicPreviews, hasHonors } from './Academic'
import { Motion } from './Motion'
import { delay, Reveal, SectionTitle } from './Reveal'
import './style.css'
import './carousel.css'
import './projects.css'
import { useLanding } from './landing'
import './landing.css'
import './day-night.css'
import './academic.css'
import './interaction.css'
const email = 'shamsuzzamanhisham@gmail.com'
const tabs = [
  {label:'Projects',key:'work',href:homeHref('work')},
  {label:'About',key:'about',href:homeHref('about')},
  {label:'Skills',key:'skills',href:homeHref('skills')},
  {label:'Research',key:'research',href:academicHref('research')},
  {label:'Awards',key:'awards',href:academicHref('awards')}
]
const fullName='Shaikh Shamsuzzaman Hisham'
function Header(){
  const [open,setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const [active,setActive]=useState('')
  useEffect(()=>{
    const update=()=>{
      const selected=[...document.querySelectorAll('main section[id]')].filter(s=>s.getBoundingClientRect().top<=innerHeight*.45).pop()
      setActive(selected?.id||'')
    }
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'&&open){setOpen(false);toggle.current?.focus()}}
    update()
    const observer=new ResizeObserver(update)
    observer.observe(document.body)
    window.addEventListener('scroll',update,{passive:true})
    window.addEventListener('keydown',escape)
    return ()=>{observer.disconnect();window.removeEventListener('scroll',update);window.removeEventListener('keydown',escape)}
  },[open])
  return <header onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}>
    <div className="wrap bar" onClick={e=>{if((e.target as Element).closest('a'))setOpen(false)}}>
      <a href={homeHref()} className="brand" aria-label="Hisham home">Hisham</a>
      <button className="toggle" ref={toggle} aria-controls="navigation" aria-expanded={open} onClick={()=>setOpen(!open)} aria-label={open?'Close menu':'Open menu'}>{open?<X/>:<Menu/>}</button>
      <nav id="navigation" aria-label="Main" className={open?'open':''}>{tabs.filter(t=>t.key!=='awards'||hasHonors).map(t=>
        <a key={t.key} href={t.href} aria-current={(isProjects && t.key==='work') || academicPage===t.key?'page':isHome && active===t.key?'location':undefined}>{t.label}</a>)}</nav>
      <QuickFind/>
      <a className="talk" href={homeHref("contact")}><Mail size={17}/>Let’s talk</a>
    </div>
  </header>
}
function Intro(){
  return <section className="intro" id="intro">
    <h1 aria-label="Hi, I’m Hisham"><span><Reveal text="Hi, I’m"/></span><br/><span>{Array.from('Hisham',(letter,i)=>
      <span key={i} className="reveal-word" style={delay(160+i*65)}>{letter}</span>
    )}</span></h1>
    <Motion wave/>
    <p className="roles">
      <span>I <a href="#work">build</a> web applications.</span>{' '}
      <span>I <a href={content.research.length?'#research':academicHref('research')}>research</a> machine learning.</span>
    </p>
    <div className="actions"><a className="button" href="#work"><Layers size={18}/>View my work</a>
      <a className="cv" href={content.cv} download><Download size={18}/>Download CV</a></div>
  </section>
}
const skills = [
  ['Data science','Python, NumPy, pandas, XGBoost, SHAP','Diabetes prediction','I compare models and study how different features influence a prediction.'],
  ['Algorithms','C, C++, Java, graph algorithms, dynamic programming','','I teach students to trace algorithms by hand before implementing them in C++.'],
  ['Frontend','HTML, CSS, JavaScript, TypeScript, React, Tailwind CSS','OmniFlow','A live task board that updates as teammates move their tasks.'],
  ['Backend','Node.js, Express, MongoDB, Oracle SQL, PHP, Firebase','Food Delivery','A shared API for the storefront and the admin dashboard.'],
  ['Design & 3D','Figma, UI/UX design, Three.js, WebGL','Aura','An interactive scene with camera controls and procedural materials.'],
  ['UI systems','Tailwind CSS, Git, GitHub, VS Code','Verve','Reusable controls with shared styles and keyboard navigation.']
]
function About({show}:{show:(name:string)=>void}){
  return <>
    <section id="about">
      <SectionTitle text="About me"/>
      <p><Reveal text="I’m Shaikh Shamsuzzaman Hisham, a computer science and engineering student focusing on data science. My research covers ECG classification, computer vision and explainable machine learning."/></p>
      <p><Reveal text="As an undergraduate teaching assistant for CSE246, I help students work through data structures and algorithms. We trace sorting, graph traversal and dynamic programming examples together, then write them in C++."/></p>
      <div className="school"><GraduationCap size={30}/><div><strong>East West University</strong><br/>BSc in Computer Science &amp; Engineering<br/>Expected graduation · Spring 2027</div></div>
    </section>
    <section id="skills"><SectionTitle text="Skills & tools"/>
      <div className="skills">{skills.map(([key,value,project,text])=><details key={key}>
        <summary><strong>{key}</strong><span>{value}</span><ChevronDown size={19}/></summary>
        <div className="example"><p>{text}</p>
          {key==='Data science'&&content.research.some(p=>p.id==='diabetes')?<a className="underlink" href={academicHref('research','diabetes')}>View {project}</a>:project && content.projects.some(p=>p.name===project) && <button aria-haspopup="dialog" onClick={()=>show(project)}>View {project}</button>}
        </div>
      </details>)}</div>
    </section>
  </>
}
const topics=['Research collaboration','Software project','Other']
function Contact(){
  const [topic,setTopic]=useState('')
  const subject=topic==='Other'?'Portfolio inquiry':topic
  const [message,setMessage]=useState('')
  async function copy(){
    try{await navigator.clipboard.writeText(email);setMessage('Email copied')}
    catch {setMessage('Select the email address to copy it.')}
    setTimeout(()=>setMessage(''),3000)
  }
  return <section id="contact">
    <SectionTitle text="Let’s talk"/>
    <p>What would you like to work on together?</p>
    <div className="topics" role="group" aria-label="Email topic">
      {topics.map(t=><button key={t} aria-pressed={topic===t} onClick={()=>setTopic(topic===t?'':t)}>{t}</button>)}
    </div>
    <div className="contact-line"><Mail size={20}/><a href={'mailto:'+email+(subject?'?subject='+encodeURIComponent(subject):'')}>{email}</a>
      <button onClick={copy} title="Copy email address" aria-label="Copy email address">{message==='Email copied'?<Check size={20}/>:<Copy size={18}/>}</button></div>
    <div className="contact-line"><Phone size={20}/><a href="tel:+8801303605857">+880 1303-605857</a></div>
    <div className="contact-line"><Github size={20}/><a href={github} target="_blank" rel="noopener noreferrer">@shamsuzzamanhisham-alt</a></div>
    <div role="status">{message||subject&&'Email subject · '+subject}</div>
  </section>
}
function Footer(){
  return <footer className="site-foot">
    <div className="wrap">
      <div className="foot-grid">
        <div className="foot-name">
          <a href={homeHref()}>{fullName}</a>
          <p>Teaching assistant at East West University<br/>Dhaka, Bangladesh</p>
        </div>
        <div className="foot-links" role="navigation" aria-label="Footer">
          <h2>Explore</h2>
          {tabs.map(t=><a key={t.key} href={t.href}>{t.key==='awards'?'Awards & certificates':t.label}</a>)}
        </div>
        <div className="foot-links">
          <h2>Connect</h2>
          <a href={'mailto:'+email}><Mail size={16}/>Email me</a>
          <a href={github} target="_blank" rel="noopener noreferrer"><Github size={16}/>GitHub</a>
          <a href={content.cv} download><Download size={16}/>Download CV</a>
        </div>
      </div>
      <div className="foot-bottom">
        <span>© {new Date().getFullYear()} Hisham</span>
        <a href="#top">Back to top <ArrowUp size={16}/></a>
      </div>
    </div>
  </footer>
}
function App(){
  const work=useRef<ProjectBrowser>(null)
  const entering=useLanding(isHome)
  return <><div id="top" aria-hidden="true"/>{entering && <div className="arrival" aria-hidden="true"><span>Hisham</span></div>}<a className="skip" href={isHome?"#home":"#content"}>Skip to content</a><Header/>
    {isProjects ? <ProjectPages/> : academicPage ? <AcademicPage kind={academicPage}/> : <main id="home" tabIndex={-1}>
      <Intro/>
      <section id="work" aria-labelledby="work-title">
        <div className="gallery-page"><ProjectWheel ref={work} embedded/></div>
      </section>
      <div className="after-work">
        <Motion/>
        <div className="bio"><About show={name=>work.current?.show(name)}/><AcademicPreviews/><Contact/></div>
      </div>
    </main>}
    <Footer/></>
}
if(new URLSearchParams(location.search).has('preview')){
  document.addEventListener('click',e=>{
    const a=(e.target as Element).closest('a')
    if(a&&a.origin===location.origin&&!a.hasAttribute('download')&&a.pathname!=="/admin/"&&!a.pathname.startsWith('/media/')){
      const u=new URL(a.href);u.searchParams.set('preview','1');a.href=u.href
    }
  },true)
  const back=document.createElement('a')
  back.href='/admin/';back.textContent='Draft preview · Return to studio';back.className='draft-back'
  document.body.append(back)
}
createRoot(document.getElementById('root')!).render(<App/>)
