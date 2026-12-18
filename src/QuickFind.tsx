import {useEffect,useRef,useState} from 'react'
import {Search,X} from 'lucide-react'
import {homeHref,academicHref,projectHref} from './routes'
import {projects} from './content'
import content from './content'

const destinations=[
  ...['Home','Projects','About','Skills','Research','Contact'].map((title,i)=>({
    title,tag:'Portfolio',hint:'',href:homeHref(['home','work','about','skills','research','contact'][i])
  })).filter(t=>t.title!=='Research'||content.research.length),
  {title:'Awards & certificates',tag:'Page',hint:'',href:academicHref('awards')},
  ...projects.map(p=>({title:p.name,href:projectHref(p.slug),tag:'Project',hint:p.tech+' '+p.title})),
  ...content.research.map(s=>({title:s.title,href:academicHref('research',s.id),tag:'Research',hint:s.area+' '+s.methods.join(' ')}))
]

export function QuickFind(){
  const ref=useRef<HTMLDialogElement>(null)
  const input=useRef<HTMLInputElement>(null)
  const [query,search]=useState('')
  const [index,select]=useState(0)
  const results=destinations.filter(x=>(x.title+' '+x.hint+' '+x.tag).toLowerCase().includes(query.trim().toLowerCase()))
  function open(){
    if(document.querySelector('dialog[open]'))return
    search('');select(0)
    ref.current?.showModal()
    input.current?.focus()
    ref.current?.querySelector('.hits')?.scrollTo(0,0)
  }
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
        e.preventDefault()
        if(ref.current?.open)ref.current.close()
        else open()
      }
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[])
  return <>
    <button className="finder" aria-label="Search portfolio" title="Search portfolio (Ctrl or ⌘ K)" onClick={open} aria-haspopup="dialog"><Search size={18}/></button>
    <dialog className="quick" ref={ref} aria-label="Search portfolio" onClick={e=>{if(e.target===ref.current)ref.current?.close()}}>
      <div className="finder-box">
        <div className="flexline"><Search size={19}/><input type="search" placeholder="Search projects, research, skills…" aria-label="Search portfolio"
          ref={input} value={query} role="combobox" aria-controls="matches" aria-expanded="true" aria-autocomplete="list"
          aria-activedescendant={results.length?'match-'+index:undefined}
          onChange={e=>{search(e.target.value);select(0);ref.current?.querySelector('.hits')?.scrollTo(0,0)}}
          onKeyDown={e=>{
            if(!results.length)return
            if(e.key==='Enter')document.getElementById('match-'+index)?.click()
            if(e.key==='ArrowUp'||e.key==='ArrowDown'){
              e.preventDefault()
              const next=(index+(e.key==='ArrowDown'?1:-1)+results.length)%results.length
              select(next)
              document.getElementById('match-'+next)?.scrollIntoView({block:'nearest',behavior:'instant'})
            }
          }}/>
          <button aria-label="Close search" onClick={()=>ref.current?.close()}><X size={19}/></button>
        </div>
        <div className="hits" role="listbox" id="matches" aria-label="Destinations">
          {results.map((t,i)=><a id={'match-'+i} key={t.href} role="option" tabIndex={-1} aria-selected={index===i}
            onMouseMove={()=>select(i)} onClick={()=>ref.current?.close()} href={t.href}>{t.title}<span>{t.tag}</span></a>)}
        </div>
        {!results.length&&<p role="status">No matches. Try “ECG” or “React”.</p>}
      </div>
    </dialog>
  </>
}