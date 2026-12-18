const image=/^\/media\/[a-f0-9-]{36}\.(png|jpg|webp)$/
const pdf=/^\/media\/[a-f0-9-]{36}\.pdf$/
export function check(ok,message='Invalid content.',status=400){
  if(!ok)throw new Response(JSON.stringify({error:message}),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}})
}
function str(v,n=220,required=false){
  check(typeof (v??'')==='string'&&(v??'').length<=n,'Check the length of the text fields.')
  const s=(v??'').trim()
  check(!required||s,'Fill in all required fields.')
  return s
}
function url(v,repository=false){
  const link=str(v,1600)
  if(!link)return ''
  check(/^https:\/\/[^\s\\]+$/i.test(link)&&URL.canParse(link),'Enter a complete HTTPS link.')
  const u=new URL(link)
  check(!u.password&&!u.username,'Remove credentials from the link.')
  if(repository)check(u.hostname==='github.com'&&/^\/[\w.-]+\/[\w.-]+\/?$/.test(u.pathname),'Use a GitHub repository link with an owner and project name.')
  return link
}
export const collections=['projects','research','awards','certificates']
export function attached(data){
  const files=new Set([data.cv])
  for(const k of collections)for(const x of data[k]){
    if(x.image)files.add(x.image)
    if(x.file)files.add(x.file)
  }
  return files
}
export async function validated(data,bucket,previous){
  check(data&&typeof data==='object')
  const out={cv:str(data.cv)}
  check(out.cv==='/Hisham-CV.pdf'||pdf.test(out.cv),'Choose a PDF for the CV.')
  for(const k of collections){
    check(Array.isArray(data[k])&&data[k].length<=100,'Keep each collection within 100 entries.')
    const ids=new Set(['top','content','navigation','home'])
    out[k]=data[k].map(p=>{
      check(p&&typeof p==='object')
      const id=str(k==='projects'?p.slug:p.id,96,true)
      check(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)&&!ids.has(id),'Use a unique address with lowercase letters, numbers and hyphens.')
      ids.add(id)
      const common={title:str(p.title,140,true),image:str(p.image)}
      check(!common.image||image.test(common.image),'Choose a valid cover image.')
      if(k==='projects'){
        check(Array.isArray(p.highlights)&&p.highlights.length<=12)
        return {...common,slug:id,name:str(p.name,28,true),type:str(p.type,90,true),detail:str(p.detail,3000,true),
          tech:str(p.tech,500),repo:url(p.repo,true),highlights:p.highlights.map(pair=>{
            check(Array.isArray(pair)&&pair.length===2)
            return [str(pair[0],120,true),str(pair[1],1800,true)]
          })}
      }
      const file=str(p.file)
      check(!file||pdf.test(file),'Choose a valid PDF.')
      if(k==='research'){
        check(Array.isArray(p.methods)&&p.methods.length<=24)
        return {...common,id,file,area:str(p.area,120,true),summary:str(p.summary,850,true),detail:str(p.detail,5000),
          methods:p.methods.map(v=>str(v,100,true)),art:['data','vision','signal'].includes(p.art)?p.art:'data',paperUrl:url(p.paperUrl)}
      }
      return {...common,id,file,issuer:str(p.issuer,160),description:str(p.description,2000),date:str(p.date,60),url:url(p.url)}
    })
  }
  const known=attached(previous)
  for(const path of attached(out)){
    if(path!=='/Hisham-CV.pdf'&&!known.has(path))check(await bucket.head(path.slice(1)),'A file could not be found. Upload it again.')
  }
  return out
}

const types={
 'image/jpeg':['jpg','ffd8ff'],'image/png':['png','89504e470d0a1a0a'],
 'image/webp':['webp','52494646'],'application/pdf':['pdf','255044462d']
}
export const mime=ext=>Object.keys(types).find(t=>types[t][0]===ext)
export async function upload(req,bucket){
  const type=req.headers.get('content-type')
  check(Object.hasOwn(types,type),'Choose a PNG, JPEG, WebP or PDF.',415)
  const [ext,magic]=types[type]
  const bytes=await readBytes(req,ext==='pdf'?15*1024*1024:6*1024*1024)
  const hex=Array.from(bytes.slice(0,12),b=>b.toString(16).padStart(2,'0')).join('')
  check(bytes.length>=32&&hex.startsWith(magic)&&(ext!=='webp'||hex.endsWith('57454250')),'The file contents do not match its type.')
  if(ext==='pdf')check(new TextDecoder().decode(bytes.slice(-1024)).includes('%%EOF'),'The PDF appears incomplete.')
  const key='media/'+crypto.randomUUID()+'.'+ext
  await bucket.put(key,bytes,{httpMetadata:{contentType:type}})
  return '/'+key
}
export async function readBytes(req,max){
  const tooBig='File or draft exceeds the allowed size.'
  check(req.body&&Number(req.headers.get('content-length'))<=max,tooBig,413)
  const reader=req.body.getReader()
  const parts=[]
  let size=0
  while(true){
    const {value,done}=await reader.read()
    if(done)break
    size+=value.length
    if(size>max){await reader.cancel();check(false,tooBig,413)}
    parts.push(value)
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer())
}