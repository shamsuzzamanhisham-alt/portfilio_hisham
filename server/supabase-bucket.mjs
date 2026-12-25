// Stores the studio snapshot, sessions and uploads in a private Supabase Storage bucket.
// Render's free disk is wiped on every deploy and restart, so it cannot hold content.
import {createHash,randomUUID} from 'node:crypto'

export function supabaseBucket({url,key,bucket}){
  const base=url.replace(/\/$/,'')+'/storage/v1/object/'
  const headers={Authorization:'Bearer '+key,apikey:key}
  const path=name=>name.split('/').map(encodeURIComponent).join('/')
  // A failed storage request must not reset the login budget or the draft.
  async function missing(r){
    if(r.status!==400&&r.status!==404)return false
    const problem=await r.json().catch(()=>null)
    return problem?.code==='NoSuchKey'||(!problem?.code&&String(problem?.statusCode)==='404'&&
      /^(?:object )?not[ _]found$/i.test(problem?.message||problem?.error||''))
  }
  const etag=bytes=>createHash('sha256').update(bytes).digest('hex')
  let lock=Promise.resolve()
  // One Render instance serves all writes, so a queue gives the conditional puts R2 offers natively.
  const serial=task=>{
    const run=lock.then(task,task)
    lock=run.catch(()=>{})
    return run
  }
  async function get(name){
    // Mutable records must be fresh for logout, replay checks and conditional writes.
    const fresh=name.startsWith('media/')?'':'?revision='+randomUUID()
    const r=await fetch(base+'authenticated/'+bucket+'/'+path(name)+fresh,{headers,redirect:'error'})
    if(await missing(r))return null
    if(!r.ok)throw Error('Storage read failed '+r.status)
    const body=new Uint8Array(await r.arrayBuffer())
    return {body,etag:etag(body),text:async()=>new TextDecoder().decode(body),json:async()=>JSON.parse(new TextDecoder().decode(body))}
  }
  async function head(name){
    const r=await fetch(base+'authenticated/'+bucket+'/'+path(name),{method:'HEAD',headers,redirect:'error'})
    if(r.status===404)return null
    if(r.status===400)return get(name)
    if(!r.ok)throw Error('Storage read failed '+r.status)
    return {etag:r.headers.get('etag')||''}
  }
  async function write(name,body,type){
    const bytes=typeof body==='string'?new TextEncoder().encode(body):body
    const r=await fetch(base+bucket+'/'+path(name),{method:'POST',redirect:'error',headers:{...headers,'Content-Type':type,'x-upsert':'true'},body:bytes})
    if(!r.ok)throw Error('Storage write failed '+r.status)
    return {etag:etag(bytes)}
  }
  async function put(name,body,{onlyIf,httpMetadata}={}){
    return serial(async()=>{
      if(onlyIf){
        const last=await get(name)
        if(onlyIf.etagDoesNotMatch==='*'&&last)return null
        if(onlyIf.etagMatches&&onlyIf.etagMatches!==last?.etag)return null
      }
      return write(name,body,httpMetadata?.contentType||(name.startsWith('media/')?'application/octet-stream':'application/json'))
    })
  }
  return {get,head,put}
}
