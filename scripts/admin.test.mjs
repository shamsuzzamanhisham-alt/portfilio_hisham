// Runs directly against the handler using synthetic credentials and local storage.
import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {portfolio} from '../worker/index.js'
import {verifier} from '../worker/auth.js'
import {supabaseBucket} from '../server/supabase-bucket.mjs'

const app=portfolio({assets:{},template:'<head></head>',adminPage:'Studio',seed:{
  cv:'/Hisham-CV.pdf',projects:[],research:[],awards:[],certificates:[]
}})
const origin='https://portfolio.test'
const state='/api/studio/state'
const password=randomUUID()
// Public RFC 6238 test key, encoded as Base32.
const example='GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'

async function fixture(version='v1'){
  const records=new Map()
  const BUCKET={
    async get(key){return records.get(key)||null},
    async put(key,body,{onlyIf}={}){
      const prev=records.get(key)
      if(onlyIf?.etagDoesNotMatch==='*'&&prev)return null
      if(onlyIf?.etagMatches&&prev?.etag!==onlyIf.etagMatches)return null
      const row={etag:randomUUID(),json:async()=>JSON.parse(body)}
      records.set(key,row)
      return row
    }
  }
  const salt=randomUUID().replaceAll('-','')
  const prefix=version==='v2'?'v2:':''
  const env={BUCKET,PORTFOLIO_AUTH:prefix+'owner:'+salt+':'+await verifier(password,salt,version)}
  const request=(url,init)=>app.fetch(new Request(origin+url,init),env)
  const login=(fields={},headers={})=>request('/auth/login',{
    method:'POST',body:new URLSearchParams({username:'owner',password,...fields}),headers:{origin,...headers}
  })
  return {env,request,login}
}
const auth=r=>({cookie:r.headers.get('set-cookie').split(';')[0]})

test('v2 credentials, same-origin login, logout and safe return path',async()=>{
  const {login,request}=await fixture('v2')
  assert.equal((await login({},{origin:'https://other.test'})).status,403)
  assert.equal((await login({password:'incorrect'})).status,401)
  const ok=await login({next:'https://other.test/'})
  assert.equal(ok.status,303)
  assert.equal(ok.headers.get('location'),'/admin/')
  const headers=auth(ok)
  assert.equal((await request(state,{headers})).status,200)
  assert.equal((await request('/auth/logout',{method:'POST',headers:{origin,...headers}})).status,303)
  assert.equal((await request(state,{headers})).status,401)
})

test('authenticator enrollment invalidates old sessions and rejects reused codes',async t=>{
  const {env,request,login}=await fixture()
  t.mock.method(Date,'now',()=>59000)
  const prior=auth(await login())
  env.PORTFOLIO_TOTP=example
  assert.equal((await request(state,{headers:prior})).status,401)
  assert.match(await (await request('/admin/')).text(),/name="otp"/)
  assert.equal((await login()).status,401)
  assert.equal((await login({otp:'123456'})).status,401)
  const results=await Promise.all([login({otp:'287082'}),login({otp:'287082'})])
  assert.deepEqual(results.map(r=>r.status).sort(),[303,401])
  const headers=auth(results.find(r=>r.status===303))
  assert.equal((await request(state,{headers})).status,200)
  assert.equal((await login({otp:'287082'})).status,401)
  env.PORTFOLIO_TOTP=''
  assert.equal((await request('/admin/')).status,503)
  assert.equal((await login()).status,503)
  assert.equal((await request('/')).status,200)
})

test('attempts are bounded per source and across the owner account, then expire',async t=>{
  let now=Date.now()
  t.mock.method(Date,'now',()=>now)
  const {login}=await fixture()
  for(let i=1;i<=3;i++){
    const headers={'cf-connecting-ip':'192.0.2.'+i}
    for(let j=0;j<8;j++)assert.equal((await login({password:'incorrect'},headers)).status,401)
    assert.equal((await login({},headers)).status,429)
  }
  assert.equal((await login()).status,429)
  now+=600001
  assert.equal((await login()).status,303)
})

test('publication validates imported draft content',async()=>{
  const {login,request,env}=await fixture()
  const headers=auth(await login())
  const live=(await (await request(state,{headers})).json()).live
  await env.BUCKET.put('studio/snapshot-v1.json',JSON.stringify({revision:3,live,draft:{...live,cv:'invalid'}}))
  const result=await request('/api/studio/change',{method:'POST',
    headers:{...headers,origin,'x-portfolio-editor':'1','content-type':'application/json'},
    body:JSON.stringify({action:'publish',revision:3})})
  assert.equal(result.status,400)
  assert.deepEqual((await (await request(state,{headers})).json()).live,live)
})

test('storage distinguishes missing objects from service failures',async t=>{
  const store=supabaseBucket({url:origin,key:'example',bucket:'test'})
  const urls=[]
  const replies=[
    [400,{statusCode:'404',message:'Object not found'}],
    [404,{code:'NoSuchKey'}],[400,{code:'InvalidRequest'}],[404,{code:'NoSuchBucket'}]
  ]
  t.mock.method(globalThis,'fetch',async url=>{
    urls.push(url)
    const [status,body]=replies.shift()
    return Response.json(body,{status})
  })
  const read=()=>store.get('private/test')
  assert.equal(await read(),null)
  assert.equal(await read(),null)
  assert.notEqual(urls[0],urls[1])
  await assert.rejects(read,/Storage read failed 400/)
  await assert.rejects(read,/Storage read failed 404/)
})
