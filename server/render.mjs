// Node entry point for Render. Wraps the portfolio handler built into dist/server/index.js.
import http from 'node:http'
import app from '../dist/server/index.js'
import {supabaseBucket} from './supabase-bucket.mjs'

const {PORT='10000',PORTFOLIO_AUTH,PORTFOLIO_TOTP,SUPABASE_URL,SUPABASE_SERVICE_KEY,SUPABASE_BUCKET='portfolio',FRONTEND_ORIGIN}=process.env
const publicUrl=process.env.PUBLIC_URL||process.env.RENDER_EXTERNAL_URL
for(const [name,value] of Object.entries({PORTFOLIO_AUTH,SUPABASE_URL,SUPABASE_SERVICE_KEY,PUBLIC_URL:publicUrl})){
  if(!value){console.error('Missing environment variable '+name);process.exit(1)}
}
const origin=new URL(publicUrl).origin
const env={BUCKET:supabaseBucket({url:SUPABASE_URL,key:SUPABASE_SERVICE_KEY,bucket:SUPABASE_BUCKET}),PORTFOLIO_AUTH,PORTFOLIO_TOTP,FRONTEND_ORIGIN}

http.createServer(async(req,res)=>{
  try{
    if(req.url==='/healthz'){res.writeHead(200);res.end('ok');return}
    if(!req.url.startsWith('/')||req.headers.host!==new URL(origin).host){res.writeHead(400);res.end();return}
    // The optional edge address is only a hint. The login budget also covers all sources.
    const init={method:req.method,headers:new Headers(req.headers)}
    if(req.method==='POST')Object.assign(init,{body:req,duplex:'half'})
    const r=await app.fetch(new Request(origin+req.url,init),env)
    res.writeHead(r.status,Object.fromEntries(r.headers))
    res.end(Buffer.from(await r.arrayBuffer()))
  }catch(e){console.error('Request failed',e.name);res.writeHead(500);res.end()}
}).listen(Number(PORT),'0.0.0.0',()=>console.log('Portfolio API listening on '+PORT))
