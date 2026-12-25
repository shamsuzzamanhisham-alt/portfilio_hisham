// RFC 6238, six digits, 30 seconds, 160-bit Base32 key (no padding).
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
function decode(secret){
  const bytes=new Uint8Array(20)
  let bits=0,buffer=0,index=0
  for(const character of secret){
    buffer=(buffer<<5)|alphabet.indexOf(character)
    bits+=5
    if(bits>=8){
      bits-=8
      bytes[index++]=(buffer>>>bits)&255
    }
  }
  return bytes
}

export async function matchingStep(secret,code,now){
  if(!/^[A-Z2-7]{32}$/.test(secret)||!/^\d{6}$/.test(code))return null
  const key=await crypto.subtle.importKey('raw',decode(secret),{name:'HMAC',hash:'SHA-1'},false,['sign'])
  const current=Math.floor(now/30000)
  let matched=null
  for(const step of [current-1,current,current+1]){
    if(step<0)continue
    const counter=new DataView(new ArrayBuffer(8))
    counter.setBigUint64(0,BigInt(step))
    const mac=new DataView(await crypto.subtle.sign('HMAC',key,counter))
    const offset=mac.getUint8(19)&15
    if((mac.getUint32(offset)&0x7fffffff)%1000000===Number(code))matched=step
  }
  return matched
}
