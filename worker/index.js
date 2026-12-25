import {guard,sameOrigin} from './auth.js'
import {attached,check,validated,readBytes,upload,mime} from './content.js'

const key='studio/snapshot-v1.json'
const privateHeaders={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'}
const json=value=>Response.json(value,{headers:privateHeaders})
const html=(body,status=200)=>new Response(body,{status,headers:{...privateHeaders,'Content-Type':'text/html; charset=utf-8',
  'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"}})
const escapeHtml=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function render(template,data,title,description){
  const safe=JSON.stringify(data).replaceAll('<','\\u003c')
  let page=template.replace('</head>',()=>'<script type="application/json" id="portfolio-data">'+safe+'</script></head>')
  if(title)page=page.replace(/<title>.*?<\/title>/,()=>'<title>'+escapeHtml(title)+' — Hisham</title>')
  if(description)page=page.replace(/<meta name="description"[^>]*>/,()=>'<meta name="description" content="'+escapeHtml(description)+'">')
  return html(page)
}
function decode(b64){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(b64)
  const text=atob(b64),out=new Uint8Array(text.length)
  for(let i=0;i<out.length;i++)out[i]=text.charCodeAt(i)
  return out
}
const binary=(body,type,name)=>new Response(body,{headers:{...privateHeaders,'Content-Type':type,...(type==='application/pdf'?{'Content-Disposition':'attachment; filename="'+name+'"'}:{})}})
export function portfolio({assets,template,adminPage,seed}){
  // Only the public entry point and its shared bundles are visitor assets.
  const visitorBundles=new Set(Array.from(template.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g),m=>m[1]))
  async function handle(req,env){
    const bucket=env.BUCKET
    const url=new URL(req.url),path=url.pathname
    const get=req.method==='GET'||req.method==='HEAD'
    const admin=path==='/admin'||path==='/admin/'
    const api=path.startsWith('/api/studio/')
    const preview=url.searchParams.has('preview')
    const privateBundle=path.startsWith('/assets/')&&!visitorBundles.has(path)
    if(path==='/api/public/content'&&get){
      // Published content only, for the separately hosted frontend.
      const record=await bucket.get(key)
      return Response.json(record?(await record.json()).live:seed,{headers:{'Cache-Control':'public, max-age=30',
        'Access-Control-Allow-Origin':env.FRONTEND_ORIGIN||'*','Vary':'Origin','X-Content-Type-Options':'nosniff'}})
    }
    if(admin||api||preview||privateBundle||path.startsWith('/auth/')||!get){
      const gate=await guard(req,env)
      if(gate)return gate
    }
    if(admin||api){
      if(admin&&get)return html(adminPage)
      if(!get){
        check(sameOrigin(req)&&req.headers.get('x-portfolio-editor')==='1','Reopen the dashboard on this site.',403)
        if(path==='/api/studio/upload')return json({path:await upload(req,bucket)})
      }
      const current=await bucket.get(key)
      const state=current?await current.json():{revision:0,live:seed,draft:null,publishedAt:null}
      if(get&&path==='/api/studio/state')return json(state)
      check(!get&&path==='/api/studio/change'&&req.headers.get('content-type')==='application/json','Invalid action.',400)
      const bytes=await readBytes(req,1024*1024)
      let change
      try{change=JSON.parse(new TextDecoder().decode(bytes))}catch{check(false)}
      const conflict='Content changed in another tab. Reload before editing again.'
      check(change?.revision===state.revision,conflict,409)
      switch(change.action){
        case 'save':
          state.draft=await validated(change.data,bucket,state.draft||state.live)
          break
        case 'discard':state.draft=null;break
        case 'publish':
          check(state.draft,'Save a draft before publishing.')
          // Imported drafts must pass the same checks as dashboard edits.
          state.live=await validated(state.draft,bucket,state.live)
          state.draft=null
          state.publishedAt=new Date().toISOString()
          break
        default:check(false,'Unknown operation.')
      }
      state.revision++
      const result=await bucket.put(key,JSON.stringify(state),{onlyIf:current?{etagMatches:current.etag}:{etagDoesNotMatch:'*'}})
      check(result,conflict,409)
      return json(state)
    }
    check(get,'Method not allowed.',405)
    if(Object.hasOwn(assets,path)&&!path.startsWith('/media/')&&path!=='/Hisham-CV.pdf'){
      const [type,base64]=assets[path]
      return new Response(decode(base64),{headers:{'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'private,no-store'}})
    }
    const record=await bucket.get(key)
    const state=record?await record.json():{live:seed}
    const data=state.live
    if(path==='/Hisham-CV.pdf'&&data.cv===path)return binary(decode(assets[path][1]),'application/pdf','Hisham-CV.pdf')
    if(path.startsWith('/media/')||path==='/Hisham-CV.pdf'){
      const file=path==='/Hisham-CV.pdf'?data.cv:path
      check(/^\/media\/[a-f0-9-]{36}\.(jpg|webp|png|pdf)$/.test(file),'File unavailable.',404)
      // Uploading never grants public access. Recheck the live references on every read.
      if(!attached(data).has(file)){
        const gate=await guard(req,env)
        if(gate)return gate
      }
      const obj=await bucket.get(file.slice(1))
      check(obj,'File unavailable.',404)
      return binary(obj.body,mime(file.split('.').pop()),file===data.cv?'Hisham-CV.pdf':'document.pdf')
    }
    if(preview)return render(template,state.draft||data,'Draft preview')
    const pages={'/':'','/projects':'Projects','/research':'Research','/awards':'Awards & certificates'}
    const route=path.replace(/\/index\.html$/,'/').replace(/\/$/,'')||'/'
    if(Object.hasOwn(pages,route))return render(template,data,pages[route])
    const project=data.projects.find(p=>route==='/projects/'+p.slug)
    if(project)return render(template,data,project.title,project.detail)
    return html('<h1>Page unavailable</h1><a href="/">Back to portfolio</a>',404)
  }
  return {async fetch(req,env){
    try{return await handle(req,env)}
    catch(e){
      if(e instanceof Response)return e
      console.error('Portfolio storage error',e.name)
      return Response.json({error:'Storage unavailable. Please retry.'},{status:503,headers:privateHeaders})
    }
  }}
}
