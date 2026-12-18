import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes,randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import app from '../dist/server/index.js'
import {verifier} from '../worker/auth.js'

test('published pages, private previews and upload lifecycle',async()=>{
  const objects=new Map()
  const BUCKET={
    async head(key){return objects.get(key)},
    async get(key){return objects.get(key)},
    async put(key,body,{onlyIf}={}){
      const last=objects.get(key)
      if(onlyIf?.etagDoesNotMatch==='*'&&last)return null
      if(onlyIf?.etagMatches&&last?.etag!==onlyIf.etagMatches)return null
      const item={body,json:async()=>JSON.parse(body),etag:randomUUID()}
      objects.set(key,item)
      return item
    }
  }
  const origin='https://example.test'
  const salt=randomBytes(16).toString('hex'),password=randomBytes(24).toString('base64url')
  const PORTFOLIO_AUTH='hisham:'+salt+':'+await verifier(password,salt)
  const request=(path,options={})=>app.fetch(new Request(origin+path,options),{BUCKET,PORTFOLIO_AUTH})
  const post=(path,body,headers={})=>request(path,{method:'POST',headers:{origin,...headers},body})
  for(const path of ['/','/projects/','/research/','/awards/']){
    const r=await request(path)
    assert.equal(r.status,200)
    const html=await r.text()
    assert.match(html,/id="portfolio-data"/)
    assert.doesNotMatch(html,/name="password"/)
    for(const [,asset] of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g))assert.equal((await request(asset)).status,200)
  }
  for(const path of ['/admin','/admin/','/?preview=1','/research/?preview','/projects/?preview=1']){
    const html=await (await request(path)).text()
    assert.match(html,/name="password"/)
    assert.doesNotMatch(html,/portfolio-data|assets\/studio/)
  }
  const state='/api/studio/state',edit='/api/studio/change',upload='/api/studio/upload'
  assert.equal((await request(state)).status,401)
  assert.equal((await post(upload,'')).status,401)
  assert.equal((await post(edit,'')).status,401)
  const login=await post('/auth/login',new URLSearchParams({username:'hisham',password,next:'/admin/'}))
  assert.equal(login.status,303)
  assert.equal(login.headers.get('location'),'/admin/')
  const headers={cookie:login.headers.get('set-cookie').split(';')[0]}
  const admin=await (await request('/admin/',{headers})).text()
  const bundle=admin.match(/src="(\/assets\/studio-[^"]+.js)"/)[1]
  assert.equal((await request(bundle)).status,401)
  assert.equal((await request(bundle,{headers})).status,200)
  const action={...headers,'x-portfolio-editor':'1'}
  assert.equal((await post(edit,'',{...action,origin:'https://other.test'})).status,403)
  const live=(await (await request(state,{headers})).json()).live
  const draft=structuredClone(live)
  const sample=readFileSync('public/Hisham-CV.pdf')
  const {path}=await (await post(upload,sample,{...action,'content-type':'application/pdf'})).json()
  assert.match(path,/^\/media\//)
  assert.equal((await request(path)).status,401)
  assert.equal((await request(path,{headers})).status,200)
  const marker=randomUUID()
  draft.research[0].title=marker
  draft.research[0].file=path
  async function change(revision,actionName,data){
    const r=await post(edit,JSON.stringify({action:actionName,revision,data}),{...action,'content-type':'application/json'})
    assert.equal(r.status,200,await r.text())
  }
  await change(0,'save',draft)
  assert.equal((await request(path,{method:'HEAD'})).status,401)
  assert(!(await (await request('/')).text()).includes(marker))
  assert(!(await (await request('/?preview=1')).text()).includes(marker))
  assert((await (await request('/?preview=1',{headers})).text()).includes(marker))
  await change(1,'publish')
  assert((await (await request('/')).text()).includes(marker))
  assert.deepEqual(Buffer.from(await (await request(path)).arrayBuffer()),sample)
  await change(2,'save',live)
  assert.equal((await request(path)).status,200)
  await change(3,'publish')
  assert.equal((await request(path)).status,401)
  assert.equal((await post('/auth/logout','',headers)).status,303)
  assert.equal((await request(state,{headers})).status,401)
  assert.equal((await request(path,{headers})).status,401)
  assert.equal((await request('/Hisham-CV.pdf')).status,200)
})
