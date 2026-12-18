import {useEffect,useRef,useState, type ReactNode} from 'react'
import {createRoot} from 'react-dom/client'
import {Layers,BookOpen,Medal,FileBadge,FileText,LogOut,ExternalLink,CloudUpload,Plus,Search,Pencil,Trash2,X,Check,Eye,ArrowDown,ArrowUp,LockKeyhole} from 'lucide-react'
import type {Data,Project,Paper,Honor} from './content'
import {Preview} from './Work'
import {AcademicArt} from './AcademicArt'
import './studio.css'

type Section=keyof Data
type Entry=Project|Paper|Honor
type Snapshot={revision:number;live:Data;draft:Data|null;publishedAt:string|null}
type Edit={section:Section;index:number}
const sections=[
  ['projects','Projects','project',Layers],['research','Research','study',BookOpen],
  ['awards','Awards','award',Medal],['certificates','Certificates','certificate',FileBadge],['cv','CV','CV',FileText]
] as const
const label=(key:Section)=>sections.find(row=>row[0]===key)!
const initial=(section:Section):Entry=>{
  if(section==='projects')return {title:'',slug:'',name:'',type:'',detail:'',tech:'',repo:'',highlights:[]}
  if(section==='research')return {title:'',id:'',area:'',summary:'',detail:'',methods:[],art:'data',paperUrl:''}
  return {title:'',id:crypto.randomUUID(),issuer:'',date:'',description:'',url:''}
}
async function request(path:string,body?:File|object){
  const res=await fetch('/api/studio/'+path,{method:body?'POST':'GET',cache:'no-store',headers:{
    'X-Portfolio-Editor':'1','Content-Type':body instanceof File?body.type:'application/json'
  },body:body instanceof File?body:body?JSON.stringify(body):undefined})
  const payload=await res.json().catch(()=>null)
  if(!res.ok||!payload)throw Error(payload?.error||'Unable to reach the editor. Reload and sign in again.')
  return payload
}
function Modal({title,children,close,busy}:{title:string;children:ReactNode;close:()=>void;busy:boolean}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const d=ref.current!;d.showModal();return ()=>d.close()},[])
  return <dialog ref={ref} aria-labelledby="modal-title" onCancel={e=>{e.preventDefault();if(!busy)close()}}>
    <div className="modal-title"><h2 id="modal-title">{title}</h2><button className="icon" aria-label="Close" disabled={busy} onClick={close}><X/></button></div>
    {children}
  </dialog>
}
function Upload({title,value,pdf=false,onChange,lock}:{title:string;value?:string;pdf?:boolean;onChange:(v:string)=>void;lock:(v:boolean)=>void}){
  const [loading,set]=useState(false)
  const [error,fail]=useState('')
  const input=useRef<HTMLInputElement>(null)
  async function change(file?:File){
    if(!file)return
    fail('')
    if(file.size>(pdf?15:6)*1024*1024){fail('Choose a smaller file.');return}
    if(!(pdf?file.type==='application/pdf':/^image\/(jpeg|png|webp)$/.test(file.type))){fail('Unsupported file type.');return}
    lock(true);set(true)
    try{
      if(!pdf){const img=await createImageBitmap(file);img.close()}
      const {path}=await request('upload',file)
      onChange(path)
    }catch(e){fail((e as Error).message)}
    finally{lock(false);set(false)}
  }
  return <div className="upload">
    {value&&!pdf?<img src={value} alt="Uploaded preview"/>:<CloudUpload size={23}/>}
    <div><b>{title}</b><small>{pdf?'PDF up to 15 MB':'PNG, JPEG or WebP up to 6 MB'}</small>
      {pdf&&value&&<a href={value} download>Download PDF</a>}
    </div>
    <input type="file" hidden aria-label={title} ref={input} accept={pdf?'application/pdf':'image/png,image/jpeg,image/webp'}
      onChange={e=>{void change(e.target.files?.[0]);e.target.value=''}}/>
    <button type="button" className="outline" onClick={()=>input.current?.click()}>{loading?'Uploading…':value?'Replace':'Upload'}</button>
    {value&&title!=='CV'&&<button type="button" className="icon" aria-label={'Remove '+title} onClick={()=>onChange('')}><X/></button>}
    {error&&<p role="alert">{error}</p>}
  </div>
}
const route=(title:string)=>title.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80).replace(/-$/,'')
function Editor({edit,data,close,save}:{edit:Edit;data:Data;close:()=>void;save:(d:Data)=>Promise<void>}){
  const {section:k,index:i}=edit
  const fresh=i<0
  const [item,set]=useState<Entry>(()=>k==='cv'||fresh?initial(k):data[k][i])
  const [cv,setCV]=useState(data.cv)
  const [manual,toggle]=useState(!fresh)
  const [busy,lock]=useState(false)
  const [error,fail]=useState('')
  const [methods,setMethods]=useState('methods' in item?item.methods.join(', '):'')
  const changed=()=>k==='cv'?cv!==data.cv:fresh?!!item.title||!!item.image||Object.values(item).some(v=>typeof v==='string'&&v.length>0&&v!=='data'&&v!==('id' in item?item.id:'')):item!==data[k][i]||('methods' in item&&methods!==item.methods.join(', '))
  useEffect(()=>{
    const prompt=(e:BeforeUnloadEvent)=>{if(changed()){e.preventDefault();e.returnValue=true}}
    window.addEventListener('beforeunload',prompt)
    return ()=>window.removeEventListener('beforeunload',prompt)
  })
  const leave=()=>{if(!changed()||window.confirm('Discard unsaved changes to this entry?'))close()}
  function patch(fields:Partial<Entry>){set(old=>({...old,...fields} as Entry))}
  function field(key:string,name:string,required=false,max=140,multiline=false,hint=''){
    const value=String(Reflect.get(item,key)??'')
    const update=(value:string)=>{
      if(key==='slug'||key==='id')toggle(true)
      const add=key==='title'&&!manual&&k!=='awards'&&k!=='certificates'?{[k==='projects'?'slug':'id']:route(value)}:{}
      patch({[key]:value,...add})
    }
    return <label>{name}{required?' *':''}
      {multiline?<textarea value={value} required={required} maxLength={max} onChange={e=>update(e.target.value)}/>:
        <input value={value} type={['repo','url','paperUrl'].includes(key)?'url':'text'} placeholder={hint} required={required} maxLength={max} onChange={e=>update(e.target.value)}/>}
    </label>
  }
  async function submit(){
    lock(true);fail('')
    try{
      const next=structuredClone(data)
      if(k==='cv')next.cv=cv
      else{
        const entry='methods' in item?{...item,methods:methods.split(',').map(v=>v.trim()).filter(Boolean)}:item
        const list:Entry[]=next[k]
        if(fresh)list.push(entry);else list[i]=entry
      }
      await save(next);close()
    }catch(e){fail((e as Error).message)}
    finally{lock(false)}
  }
  return <Modal title={(fresh?'Add ':'Edit ')+label(k)[2]} close={leave} busy={busy}>
    <form onSubmit={e=>{e.preventDefault();void submit()}}>
      <fieldset disabled={busy}>
        {k==='cv'?<Upload title="CV" value={cv} pdf onChange={setCV} lock={lock}/>:<>
          {field('title','Title',true)}
          {'slug' in item&&<>
            <div className="pair">{field('name','Wheel label',true,28)}{field('type','Category',true,90)}</div>
            {field('slug','Project URL slug',true,96)}
            <small>Use lowercase letters, numbers and hyphens. Changing a published address breaks old links and disconnects its demo.</small>
            {field('detail','Description',true,3000,true)}
            {field('tech','Technologies',false,500,false,'React, Node.js')}
            {field('repo','GitHub repository',false,1600,false,'https://github.com/owner/repository')}
            {item.highlights.map(([h,t],index)=>{
              const update=(j:number,v:string)=>patch({highlights:item.highlights.map((pair,n)=>n===index?pair.map((a,b)=>j===b?v:a):pair)})
              return <div className="note" key={index}>
                <label>Highlight title<input value={h} required maxLength={120} onChange={e=>update(0,e.target.value)}/></label>
                <label>Text<textarea value={t} required maxLength={1800} onChange={e=>update(1,e.target.value)}/></label>
                <button type="button" className="remove" onClick={()=>patch({highlights:item.highlights.filter((_,n)=>n!==index)})}>Remove highlight</button>
              </div>
            })}
            <button className="outline" type="button" onClick={()=>patch({highlights:[...item.highlights,['','']]})}><Plus/>Add highlight</button>
          </>}
          {'methods' in item&&<>
            {field('area','Research area',true,120)}
            {field('id','Research URL slug',true,96)}
            <small>Keep existing addresses to preserve shared links and interactive illustrations.</small>
            {field('summary','Research question or summary',true,850,true)}
            {field('detail','Details',false,5000,true)}
            <label>Methods, separated by commas<input value={methods} onChange={e=>setMethods(e.target.value)}/></label>
            <label>Illustration<select value={item.art} onChange={e=>patch({art:e.target.value})}>
              <option value="data">Data</option><option value="vision">Microscopy</option><option value="signal">Signal</option>
            </select></label>
            {field('paperUrl','Paper link',false,1600,false,'https://…')}
          </>}
          {'issuer' in item&&<>
            {field('issuer','Issuer',false,160)}
            {field('date','Date',false,60,false,'December 2026')}
            {field('description','Description',false,2000,true)}
            {field('url','Verification link',false,1600,false,'https://…')}
          </>}
          {'file' in item||k!=='projects'?<Upload title={k==='research'?'Paper':'Document'} pdf value={'file' in item?item.file:''} lock={lock} onChange={file=>patch({file})}/>:null}
          {k==='research'&&<small>A custom cover replaces the interactive illustration for this study.</small>}
          <Upload title="Cover image" value={item.image} lock={lock} onChange={image=>patch({image})}/>
        </>}
      </fieldset>
      <div className="buttons">{error&&<p role="alert">{error}</p>}
        <button className="outline" type="button" disabled={busy} onClick={leave}>Cancel</button>
        <button className="primary" disabled={busy||(k==='cv'&&cv===data.cv)}>{busy?'Please wait…':'Save draft'}</button>
      </div>
    </form>
  </Modal>
}

function Thumb({entry,index,section}:{entry:Entry;index:number;section:Section}){
  return <span className="thumb">{entry.image?<img src={entry.image} alt=""/>:
    'slug' in entry?<Preview index={index} item={entry}/>:<AcademicArt art={'art' in entry?entry.art:section}/>}</span>
}
const entryKey=(p:Entry)=>'slug' in p?p.slug:p.id
const equal=(a:unknown,b:unknown)=>JSON.stringify(a,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).filter(([,x])=>x!=='').sort(([a],[b])=>a.localeCompare(b))):v)===JSON.stringify(b,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).filter(([,x])=>x!=='').sort(([a],[b])=>a.localeCompare(b))):v)
function Studio(){
  const [state,update]=useState<Snapshot|null>(null)
  const [error,fail]=useState('')
  const [section,choose]=useState<Section>('projects')
  const [query,search]=useState('')
  const [edit,open]=useState<Edit|null>(null)
  const [confirm,ask]=useState<'publish'|'discard'|number|null>(null)
  const [busy,lock]=useState(false)
  const [message,say]=useState('')
  useEffect(()=>{request('state').then(update).catch(e=>fail(e.message))},[])
  useEffect(()=>{const timer=setTimeout(()=>say(''),3500);return ()=>clearTimeout(timer)},[message])
  if(!state)return <main className="startup">{error?<><h1>Portfolio studio</h1><p>{error}</p><a href="/admin/">Return to sign in</a></>:<p>Opening your studio…</p>}</main>
  const data=state.draft||state.live
  const list:Entry[]=section==='cv'?[]:data[section]
  const rows=list.map((entry,i)=>({entry,i})).filter(({entry})=>
    [entry.title,'type' in entry?entry.type+' '+entry.name:'area' in entry?entry.area:entry.issuer].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const changes=sections.filter(([k])=>!equal(data[k],state.live[k])).map(([,name])=>name)
  const [_,heading,unit]=label(section)
  const revision=state.revision
  async function change(action:string,data?:Data){
    const next=await request('change',{action,data,revision})
    update(next);say(action==='save'?'Draft saved':action==='publish'?'Portfolio updated':'Draft discarded')
  }
  async function act(action:()=>Promise<void>){
    lock(true);fail('')
    try{await action();ask(null)}
    catch(e){fail((e as Error).message)}
    finally{lock(false)}
  }
  function reorder(index:number,dir:number){
    if(section==='cv')return
    const next=structuredClone(data)
    const items:Entry[]=next[section]
    items.splice(index+dir,0,...items.splice(index,1))
    void act(()=>change('save',next))
  }
  function doConfirm(){
    if(confirm==='publish'||confirm==='discard')return change(confirm)
    const next=structuredClone(data)
    if(section!=='cv'&&typeof confirm==='number')next[section].splice(confirm,1)
    return change('save',next)
  }
  const add=(i:number)=>{fail('');open({section,index:i})}
  return <div className="shell">
    <aside>
      <a className="identity" href="/admin/">Hisham<span>Studio</span></a>
      <nav aria-label="Manage portfolio">
        {sections.map(([k,title,,Icon])=><button key={k} aria-current={section===k?'page':undefined}
          onClick={()=>{choose(k);search('');fail('')}}><Icon/>{title}
          {k!=='cv'&&<small>{data[k].length}</small>}</button>)}
      </nav>
      <div className="owner"><span><LockKeyhole/>Owner access</span>
        <form action="/auth/logout" method="post"><button><LogOut/>Sign out</button></form></div>
    </aside>
    <main>
      <div className="topbar">
        <a href="/" target="_blank" rel="noopener">View portfolio<ExternalLink/></a>
        <div className="publish">
          {state.draft&&<><button className="discard" disabled={busy} onClick={()=>ask('discard')}>Discard draft</button>
          <a className="outline" href={({projects:'/?preview=1#work',research:'/research/?preview=1',awards:'/awards/?preview=1#awards',certificates:'/awards/?preview=1#certificates',cv:'/?preview=1'}[section])} target="_blank" rel="noopener"><Eye/>Preview</a></>}
          <button className="primary" disabled={busy||!state.draft} onClick={()=>ask('publish')}>Publish changes</button>
        </div>
      </div>
      <div className="workspace">
        <div className="status">{state.draft?<><Pencil/>Draft saved · {changes.join(', ')||'No differences'}</>:<><Check/>Up to date{state.publishedAt&&' · '+new Date(state.publishedAt).toLocaleDateString()}</>}</div>
        <div className="page-heading"><h1>{heading}</h1>
          <button disabled={busy} className="primary" onClick={()=>add(section==='cv'?0:-1)}>{section==='cv'?<><CloudUpload/>Update CV</>:<><Plus/>Add {unit}</>}</button>
        </div>
        {error&&confirm===null&&<p role="alert">{error}</p>}
        {section==='cv'?<div className="cv-box"><FileText/><div><h2>Hisham’s CV</h2>
          <p>Both download links use this document.</p><a href={data.cv} download>Download {state.draft&&data.cv!==state.live.cv?'draft':'current'} CV</a></div></div>:<>
          {list.length>0&&<label className="search"><Search/><input value={query} type="search" placeholder={'Search '+heading.toLowerCase()} aria-label={'Search '+heading.toLowerCase()} onChange={e=>search(e.target.value)}/></label>}
          <div className="entries">
            {rows.map(({entry:p,i})=>{
              const prev=(state.live[section] as Entry[]).find(t=>entryKey(t)===entryKey(p))
              const live=!!prev&&equal(p,prev)
              return <article key={entryKey(p)}>
                <button className="record" disabled={busy} onClick={()=>add(i)}>
                  <Thumb entry={p} index={i} section={section}/>
                  <span><b>{p.title}</b><small>{'type' in p?p.type:'area' in p?p.area:[p.issuer,p.date].filter(Boolean).join(' · ')}</small></span>
                </button>
                <span className={live?'badge live':'badge'}>{live?'Published':prev?'Edited':'New'}</span>
                <div className="tools">
                  {section==='projects'&&!query&&<><button className="icon" disabled={busy||i===0} onClick={()=>reorder(i,-1)} aria-label={'Move up '+p.title}><ArrowUp/></button>
                  <button className="icon" disabled={busy||i===list.length-1} onClick={()=>reorder(i,1)} aria-label={'Move down '+p.title}><ArrowDown/></button></>}
                  <button className="icon" disabled={busy} aria-label={'Edit '+p.title} onClick={()=>add(i)}><Pencil/></button>
                  <button className="icon remove" disabled={busy} aria-label={'Delete '+p.title} onClick={()=>ask(i)}><Trash2/></button>
                </div>
              </article>
            })}
            {!rows.length&&<div className="empty">{list.length?'No matches. Try another search.':'No entries yet. Add your first '+unit+' when you’re ready.'}</div>}
          </div>
        </>}
      </div>
      <form className="mobile-out" action="/auth/logout" method="post"><button><LogOut/>Sign out</button></form>
    </main>
    {message&&<div className="toast" role="status"><Check/>{message}</div>}
    {edit&&<Editor edit={edit} data={data} close={()=>open(null)} save={d=>change('save',d)}/>}
    {confirm!==null&&<Modal busy={busy} title={typeof confirm==='number'?'Delete '+unit+'?':confirm==='publish'?'Publish changes?':'Discard all changes?'} close={()=>{ask(null);fail('')}}>
      <div className="confirm">{typeof confirm==='number'?'Remove “'+list[confirm].title+'” from the draft? It will stay on the portfolio until you publish.':
        confirm==='publish'?'Publish '+(changes.join(', ')||'the portfolio')+'? Anyone can view the published content and download its attached files.':'Replace the entire draft with the published version? This affects every section.'}
        {error&&<p role="alert">{error}</p>}
      </div>
      <div className="buttons">
        <button disabled={busy} className="outline" onClick={()=>{ask(null);fail('')}}>Cancel</button>
        <button disabled={busy} className={confirm==='publish'?'primary':'danger'} onClick={()=>act(doConfirm)}>{busy?'Please wait…':typeof confirm==='number'?'Delete from draft':confirm==='publish'?'Publish now':'Discard all'}</button>
      </div>
    </Modal>}
  </div>
}
createRoot(document.getElementById('root')!).render(<Studio/>)
