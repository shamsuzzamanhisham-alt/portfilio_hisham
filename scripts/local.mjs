// Local test server only. Nothing here is included in the hosted Worker.
import http from 'node:http'
import {randomUUID} from 'node:crypto'
import app from '../dist/server/index.js'
const records=new Map()
const bucket={
  async head(key){return records.get(key)},
  async get(key){
    const r=records.get(key)
    return r?{...r,text:async()=>String(r.body),json:async()=>JSON.parse(r.body)}:null
  },
  async put(key,body,{onlyIf}={}){
    if(onlyIf?.etagDoesNotMatch==='*'&&records.has(key))return null
    if(onlyIf?.etagMatches&&records.get(key)?.etag!==onlyIf.etagMatches)return null
    const record={body,etag:randomUUID()}
    records.set(key,record)
    return record
  }
}
import {verifier} from '../worker/auth.js'
const salt=randomUUID().replaceAll('-','')
const password=process.env.TEST_PASSWORD||randomUUID()
const PORTFOLIO_AUTH='hisham:'+salt+':'+await verifier(password,salt)
if(!process.env.TEST_PASSWORD)console.log('Temporary local test login: hisham / '+password)
const port=Number(process.env.PORT||4637)
const origin='http://127.0.0.1:'+port
http.createServer(async(req,res)=>{
  try{
    if(req.headers.host!=='127.0.0.1:'+port){res.writeHead(400);res.end();return}
    const headers=new Headers(req.headers)

    const init={method:req.method,headers}
    if(req.method==='POST')Object.assign(init,{body:req,duplex:'half'})
    const r=await app.fetch(new Request(origin+req.url,init),{BUCKET:bucket,PORTFOLIO_AUTH})
    res.writeHead(r.status,Object.fromEntries(r.headers))
    res.end(Buffer.from(await r.arrayBuffer()))
  }catch(e){console.error(e.message);res.writeHead(500);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('Local studio (in-memory test data) '+origin+'/admin/'))
