import seed from './academic.json'
import {projects as starter} from './catalog.mjs'
export type Project={name:string;slug:string;title:string;detail:string;tech:string;repo?:string;type:string;highlights:string[][];image?:string}
export type Paper={title:string;id:string;art:string;area:string;methods:string[];detail:string;summary:string;image?:string;paperUrl?:string;file?:string}
export type Honor={id:string;title:string;issuer:string;date:string;description?:string;image?:string;url?:string;file?:string}
export type Data={projects:Project[];research:Paper[];awards:Honor[];certificates:Honor[];cv:string}

// The backend embeds the data in its pages. The static frontend fetches it from the API instead.
const api=(import.meta.env.VITE_API_URL||'').replace(/\/$/,'')
const embedded=document.getElementById('portfolio-data')?.textContent
const upload=(path?:string)=>path&&path.startsWith('/media/')?api+path:path

async function load():Promise<Data>{
  if(embedded)return JSON.parse(embedded)
  // The free backend sleeps when idle. Show the bundled content rather than a blank page while it wakes.
  const fallback={projects:starter,...seed,cv:'/Hisham-CV.pdf'} as unknown as Data
  if(!api)return fallback
  try{
    const response=await fetch(api+'/api/public/content',{signal:AbortSignal.timeout(6000)})
    if(!response.ok)throw Error()
    const data:Data=await response.json()
    data.cv=upload(data.cv)!
    for(const list of [data.projects,data.research,data.awards,data.certificates])
      for(const item of list as {image?:string;file?:string}[]){item.image=upload(item.image);item.file=upload(item.file)}
    return data
  }catch{return fallback}
}
export const content:Data=await load()
export const projects=content.projects
export default content
// Recheck the session on history restores, including after a sign-out.
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
