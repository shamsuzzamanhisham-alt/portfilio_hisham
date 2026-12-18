// Prints a new admin password and the matching PORTFOLIO_AUTH value for the Render environment.
import {randomBytes} from 'node:crypto'
import {verifier} from '../worker/auth.js'
const salt=randomBytes(16).toString('hex')
const custom=process.argv[2]
if(custom!==undefined&&custom.length<12){console.error('Password must be at least 12 characters.');process.exit(1)}
const password=custom??randomBytes(24).toString('base64url')
console.log('Admin username   hisham\nAdmin password   '+password+'\n\nPORTFOLIO_AUTH   hisham:'+salt+':'+await verifier(password,salt)+
  '\n\nSave the password in a password manager. Put only the PORTFOLIO_AUTH line in Render.')
