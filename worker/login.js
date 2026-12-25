export function loginPage(next,error,mfa){
  const admin=next.startsWith('/admin')
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sign in · Hisham</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f8f7f4;color:#181916;font:1rem/1.55 system-ui,sans-serif;min-height:100svh;display:grid;grid-template-rows:auto 1fr}
header{background:#111;color:white;display:flex;align-items:center;justify-content:space-between;padding:1rem 7vw}
header b{font:600 1.65rem Georgia,serif;letter-spacing:-.05em}
header span{display:flex;align-items:center;gap:.5rem;font-size:.86rem}
main{display:grid;place-items:center;padding:2.5rem 6vw}
section{width:min(100%,24rem)}
.mark{color:#16483f;display:block;margin:0 0 1.2rem}
h1{font:600 clamp(2.2rem,6vw,3.2rem)/1.1 Georgia,serif;letter-spacing:-.055em;margin:0 0 .65rem}
p{color:#595c55;margin:0 0 1.75rem}
label{font-weight:600;font-size:.92rem;display:block;margin:1.15rem 0}
input,button{font:400 1rem system-ui;width:100%;border:1px solid #c5c8c1;background:white;border-radius:.75rem;min-height:52px;padding:.8rem 1rem;color:inherit}
input{margin-top:.5rem}
button{cursor:pointer;background:#16483f;border:0;color:white;border-radius:3rem;font-weight:600;margin:.65rem 0 1rem}
button:hover{background:#112f29}
:focus-visible{outline:3px solid #976627;outline-offset:3px}
[role=alert]{color:#952f21;font-size:.925rem;margin:0}
small{display:block;text-align:center;color:#5d6059;font-size:.875rem}
small a{color:#16483f;text-underline-offset:.2em}
</style></head>
<body><header><b>Hisham</b><span><svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="8" width="14" height="10" rx="2"/><path d="M6 8V6a4 4 0 118 0v2M10 12v3"/></svg>Private access</span></header>
<main><section><svg class="mark" aria-hidden="true" viewBox="-34 -34 68 68" width="68" height="68" stroke="currentColor" fill="none">${Array.from({length:20},(_,i)=>'<ellipse rx="31" ry="14" transform="rotate('+i*9+')"/>').join('')}</svg>
<h1>Admin sign in</h1><p>${admin?'Manage your portfolio and publish changes.':'Sign in to preview unpublished changes.'}</p>
<form action="/auth/login" method="post">
<input type="hidden" name="next" value="${next}">
<label>Username<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="64"></label>
<label>Password<input type="password" name="password" autocomplete="current-password" required maxlength="200"></label>
${mfa?'<label>Authenticator code<input type="text" name="otp" autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{6}" required maxlength="6"></label>':''}
${error?'<p role="alert">'+error+'</p>':''}
<button type="submit">Sign in</button>
</form><small><a href="/">View public portfolio</a></small>
</section></main></body></html>`
}
