import {check,readBytes} from './content.js'
import {loginPage} from './login.js'

const enc=new TextEncoder()
const hex=buf=>Array.from(new Uint8Array(buf),n=>n.toString(16).padStart(2,'0')).join('')
const hash=async value=>hex(await crypto.subtle.digest('SHA-256',enc.encode(value)))
const tokenName='__Host-portfolio'
const lifetime=4*3600
const sessions='private/admin-sessions-v2'
const noCache={'Cache-Control':'private, no-store','Referrer-Policy':'same-origin','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'}
const cookie=(token,ttl)=>tokenName+'='+token+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+ttl
function redirect(to,token=''){
  return new Response(null,{status:303,headers:{...noCache,Location:to,'Set-Cookie':cookie(token,token?lifetime:0)}})
}

// The generated password contains 192 bits of randomness. Never accept a default credential.
export async function verifier(password,salt){
  const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits'])
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:100000,hash:'SHA-256'},key,256)
  return hex(bits)
}
async function same(a,b){
  const key=await crypto.subtle.importKey('raw',crypto.getRandomValues(new Uint8Array(32)),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
  const tag=await crypto.subtle.sign('HMAC',key,enc.encode(a))
  return crypto.subtle.verify('HMAC',key,tag,enc.encode(b))
}
function localPath(value){
  return /^\/(?:admin\/?|(?:research\/?|projects(?:\/[a-z0-9-]+)?\/?|awards\/?)?\?preview=1)$/.test(value||'')?value:'/admin/'
}
async function update(bucket,name,apply){
  for(let i=0;i<4;i++){
    const record=await bucket.get(name)
    const data=apply(record?await record.json():[])
    const onlyIf=record?{etagMatches:record.etag}:{etagDoesNotMatch:'*'}
    if(await bucket.put(name,JSON.stringify(data),{onlyIf}))return
  }
  check(false,'Please try again in a moment.',429)
}
function loginWindow(next,error='',status=200){
  return new Response(loginPage(localPath(next),error),{status,headers:{...noCache,'Content-Type':'text/html; charset=utf-8',
    'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"}})
}
export function sameOrigin(req){
  return req.method==='POST'&&req.headers.get('origin')===new URL(req.url).origin&&[null,'same-origin'].includes(req.headers.get('sec-fetch-site'))
}
export async function guard(req,{BUCKET:bucket,PORTFOLIO_AUTH:secret}){
  const url=new URL(req.url)
  const path=url.pathname
  if(req.method==='GET'&&path==='/auth/login')return loginWindow('/admin/')
  check(/^[a-z0-9_-]{3,32}:[a-f0-9]{32}:[a-f0-9]{64}$/.test(secret||''),'Sign-in is temporarily unavailable.',503)
  const [user,salt,expected]=secret.split(':')
  if(path==='/auth/login'&&req.method==='POST'){
    check(sameOrigin(req)&&req.headers.get('content-type')?.split(';')[0]==='application/x-www-form-urlencoded','Refresh the sign-in page.',403)
    const fields=new URLSearchParams(new TextDecoder().decode(await readBytes(req,2048)))
    const next=localPath(fields.get('next'))
    const ip=req.headers.get('cf-connecting-ip')||'unknown'
    const bin='private/attempts-'+(await hash(salt+ip)).slice(0,4)
    const now=Date.now()
    try{
      await update(bucket,bin,attempts=>{
        const recent=attempts.filter(t=>t>now-600000)
        check(recent.length<8,'Please wait before trying again.',429)
        return [...recent,now]
      })
    }catch(e){
      if(e.status===429)return loginWindow(next,'Too many attempts. Try again in 10 minutes.',429)
      throw e
    }
    const digest=await verifier(fields.get('password')||'',salt)
    if(!await same(expected,digest)||fields.get('username')?.trim().toLowerCase()!==user)
      return loginWindow(next,'The username or password is incorrect.',401)
    const token=hex(crypto.getRandomValues(new Uint8Array(32)))
    const id=await hash(secret+token)
    await update(bucket,sessions,rows=>[...rows.filter(s=>s.until>now).slice(-7),{id,until:now+lifetime*1000}])
    await update(bucket,bin,()=>[])
    return redirect(next,token)
  }
  const token=req.headers.get('cookie')?.match(/(?:^|;\s*)__Host-portfolio=([a-f0-9]{64})(?:;|$)/)?.[1]
  const id=token?await hash(secret+token):null
  if(path==='/auth/logout'){
    check(sameOrigin(req),'Invalid sign-out request.',403)
    if(id)await update(bucket,sessions,rows=>rows.filter(s=>s.id!==id&&s.until>Date.now()))
    return redirect('/')
  }
  if(id){
    const record=await bucket.get(sessions)
    if(record&&(await record.json()).some(s=>s.id===id&&s.until>Date.now()))return null
  }
  if(req.method==='GET'&&/^\/(admin\/?|research\/?|projects(\/[a-z0-9-]+)?\/?|awards\/?)?$/.test(path))
    return loginWindow(path+(url.searchParams.has('preview')?'?preview=1':''))
  return Response.json({error:'Please sign in again.'},{status:401,headers:noCache})
}
