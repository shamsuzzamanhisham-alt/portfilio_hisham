import http from 'node:http'
import {randomBytes,randomUUID} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync,renameSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import app from '../dist/server/index.js'
import {verifier} from '../worker/auth.js'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const active=new Map()
const snapshot='studio/snapshot-v1.json'
const safeMedia=/^media\/[a-f0-9-]{36}\.(pdf|png|jpg|webp)$/
mkdirSync('local-data/media',{recursive:true})
function filename(key){
 if(key===snapshot)return 'snapshot-v1.json'
 if(safeMedia.test(key))return key
 if(!/^private\/[a-z0-9-]+$/.test(key))throw Error('Invalid storage key')
}
function read(key){
 if(active.has(key))return active.get(key)
 const name=filename(key)
 if(!name)return null
 const path=existsSync('local-data/'+name)?'local-data/'+name:'backup/'+name
 if(!existsSync(path))return null
 const item={body:readFileSync(path),etag:randomUUID()}
 active.set(key,item)
 return item
}
const bucket={
 async get(key){
   const item=read(key)
   return item?{...item,text:async()=>String(item.body),json:async()=>JSON.parse(String(item.body))}:null
 },
 async head(key){return read(key)},
 async put(key,body,{onlyIf}={}){
   const last=read(key)
   if(onlyIf?.etagDoesNotMatch==='*'&&last)return null
   if(onlyIf?.etagMatches&&onlyIf.etagMatches!==last?.etag)return null
   const name=filename(key)
   if(name){
     const path='local-data/'+name
     const tmp=path+'.'+randomUUID()+'.tmp'
     writeFileSync(tmp,body)
     renameSync(tmp,path)
   }
   const item={body,etag:randomUUID()}
   active.set(key,item)
   return item
 }
}
const salt=randomBytes(16).toString('hex')
const password=randomBytes(15).toString('base64url')
const PORTFOLIO_AUTH='hisham:'+salt+':'+await verifier(password,salt)
const origin='http://127.0.0.1:4637'
const server=http.createServer(async(req,res)=>{
 try{
   if(req.headers.host!=='127.0.0.1:4637'||!req.url.startsWith('/')){res.writeHead(400);res.end();return}
   const headers=new Headers(req.headers)
   headers.delete('cf-connecting-ip')
   const session=headers.get('cookie')?.match(/(?:^|;\s*)portfolioLocal=([a-f0-9]{64})(?:;|$)/)
   headers.delete('cookie')
   if(session)headers.set('cookie','__Host-portfolio='+session[1])
   const init={method:req.method,headers}
   if(req.method==='POST')Object.assign(init,{body:req,duplex:'half'})
   const r=await app.fetch(new Request(origin+req.url,init),{BUCKET:bucket,PORTFOLIO_AUTH})
   const out=Object.fromEntries(r.headers)
   // HTTP loopback only. Keep local cookies separate from hosted HTTPS sessions.
   if(out['set-cookie'])out['set-cookie']=out['set-cookie'].replace('__Host-portfolio=','portfolioLocal=').replace('; Secure','')
   res.writeHead(r.status,out)
   res.end(Buffer.from(await r.arrayBuffer()))
 }catch{res.writeHead(500);res.end('Local portfolio error. Check the extracted files and write access.')}
})
server.on('error',err=>{console.error(err.code==='EADDRINUSE'?'Port 4637 is busy. Close the other preview and try again.':err.message);process.exitCode=1})
server.listen(4637,'127.0.0.1',()=>{
 console.log('Hisham | Local portfolio\n\nWebsite    '+origin+'/\nDashboard  '+origin+'/admin/\n\nUsername   hisham\nPassword   '+password+'\n\nThis password changes on restart. Edits stay in local-data.\nKeep this window open. Press Ctrl+C to stop.')
})
