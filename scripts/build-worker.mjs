import {readFileSync as read,readdirSync} from 'node:fs'
import {build} from 'esbuild'
import {projects} from '../src/catalog.mjs'
const dir='node_modules/.portfolio-client/'
const types={css:'text/css',js:'text/javascript',svg:'image/svg+xml',jpg:'image/jpeg',webp:'image/webp',png:'image/png',pdf:'application/pdf',woff2:'font/woff2',mp4:'video/mp4',txt:'text/plain'}
const assets={}
for(const path of readdirSync(dir,{recursive:true})){
 const type=types[path.split('.').pop()]
 if(type)assets['/'+path.replaceAll('\\','/')]=[type,read(dir+path).toString('base64')]
}
const seed={projects,...JSON.parse(read('src/academic.json','utf8').replace(/^\uFEFF/,'')),cv:'/Hisham-CV.pdf'}
const settings={assets,seed,template:read(dir+'index.html','utf8'),adminPage:read(dir+'admin.html','utf8')}
await build({stdin:{contents:"import {portfolio} from './worker/index.js';export default portfolio("+JSON.stringify(settings)+")",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'browser',target:'es2022',outfile:'dist/server/index.js',minify:true})