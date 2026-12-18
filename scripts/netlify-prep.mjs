// Finishes the static frontend build for Netlify. The admin dashboard lives on the Render backend.
import {writeFileSync,rmSync} from 'node:fs'
const out=process.env.OUT_DIR||'dist-web'
const api=(process.env.VITE_API_URL||'').replace(/\/$/,'')
if(!api)throw Error('Set VITE_API_URL to the Render backend address before building the frontend.')
rmSync(out+'/admin.html',{force:true})
writeFileSync(out+'/_redirects',[
  '/admin  '+api+'/admin/  302',
  '/admin/*  '+api+'/admin/  302',
  '/*  /index.html  200',''
].join('\n'))
