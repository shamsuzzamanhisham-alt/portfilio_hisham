// Run locally in a private terminal. Never supply a password on the command line.
import {randomBytes} from 'node:crypto'
import {verifier} from '../worker/auth.js'

if(process.argv.length!==2){
  console.error('Run node scripts/make-auth.mjs without arguments to generate new credentials.')
  process.exit(1)
}
const salt=randomBytes(16).toString('hex')
const password=randomBytes(24).toString('base64url')
const digest=await verifier(password,salt,'v2')
console.log('Admin username   hisham\nAdmin password   '+password+'\n\nPORTFOLIO_AUTH   v2:hisham:'+salt+':'+digest+
  '\n\nSave the password in a password manager. Set only the PORTFOLIO_AUTH value in Render.')
