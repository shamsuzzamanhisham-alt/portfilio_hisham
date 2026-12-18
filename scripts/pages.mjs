import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {projects} from '../src/catalog.mjs'
const academic=JSON.parse((await readFile('src/academic.json','utf8')).replace(/^\uFEFF/,''))
const studyIds=new Set(['top','content','navigation'])
for(const item of academic.research){
  if(!item.id || studyIds.has(item.id) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(item.id))throw Error('Invalid or duplicate research ID: '+item.id)
  studyIds.add(item.id)
}
for(const item of [...academic.research,...academic.awards,...academic.certificates]){
  if(!item.title?.trim())throw Error('Academic entries need a title')
  const link=item.paperUrl || item.url
  if(link && (!URL.canParse(link) || !/^https?:\/\/\S+$/i.test(link)))throw Error('Expected a complete web URL for '+item.title)
}
const html=await readFile('dist/index.html','utf8')
const attr=text=>text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
const ids=new Set()
for(const p of [{slug:'',title:'Projects',detail:'Browse development projects by Hisham and explore the source code for public repositories.'},...projects]){
  if(ids.has(p.slug)||!/^[a-z0-9-]*$/.test(p.slug))throw Error('Invalid project slug: '+p.slug)
  ids.add(p.slug)
  if(p.repo && !/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(p.repo)) throw Error('Expected a repository URL for '+p.slug)
  const directory='dist/projects'+(p.slug?'/'+p.slug:'')
  await mkdir(directory,{recursive:true})
  await writeFile(directory+'/index.html',html
    .replace(/<title>.*?<\/title>/,'<title>'+attr(p.title)+' — Hisham</title>')
    .replace(/<meta name="description" content="[^"]*"/,'<meta name="description" content="'+attr(p.detail)+'"'))
}

for(const [path,title,description] of [
  ['research','Research','Machine learning research by Shaikh Shamsuzzaman Hisham, including ECG classification, image segmentation and explainable models.'],
  ['awards','Awards & certificates','Awards and certificates from Shaikh Shamsuzzaman Hisham.']
]){
  await mkdir('dist/'+path,{recursive:true})
  await writeFile('dist/'+path+'/index.html',html
    .replace(/<title>.*?<\/title>/,'<title>'+attr(title)+' — Hisham</title>')
    .replace(/<meta name="description" content="[^"]*"/,'<meta name="description" content="'+attr(description)+'"'))
}
