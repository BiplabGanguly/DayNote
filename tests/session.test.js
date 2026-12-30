import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../server/app.js';
import {issueSession,verifySession,SESSION_TTL_SECONDS} from '../server/session.js';

const password='unique-test-only-daynote-password';
const basic=pass=>'Basic '+Buffer.from('daynote:'+pass).toString('base64');
const cookiePair=response=>response.headers.get('set-cookie')?.split(';')[0];

test('session tokens expire, renew near expiry, and reject tampering or password changes',()=>{
 const time=Date.now();
 const token=issueSession(password,time);
 assert.notEqual(issueSession(password,time),token,'Each browser gets a distinct random token');
 assert.equal(verifySession(token,password,time).needsRenewal,false);
 assert.equal(verifySession(token,password,time+(SESSION_TTL_SECONDS-100)*1000).needsRenewal,true);
 assert.equal(verifySession(token,password,time+SESSION_TTL_SECONDS*1000),null);
 assert.equal(verifySession(token,password+'changed',time),null);
 const modified=token.slice(0,-1)+(token.at(-1)==='A'?'B':'A');
 assert.equal(verifySession(modified,password,time),null);
 assert.equal(verifySession('invalid',password,time),null);
});

test('remembered browser can access API without Basic credentials and preserves CSRF protection',async()=>{
 const previous={...process.env};
 process.env.DAYNOTE_PASSWORD=password;
 delete process.env.VERCEL;
 process.env.NODE_ENV='test';
 const server=app.listen(0,'127.0.0.1');
 await new Promise(resolve=>server.once('listening',resolve));
 const url='http://127.0.0.1:'+server.address().port;
 try{
  let response=await fetch(url+'/api/health');assert.equal(response.status,401);assert.equal(response.headers.get('set-cookie'),null);
  response=await fetch(url+'/api/unlock',{headers:{authorization:basic(password)},redirect:'manual'});
  assert.equal(response.status,302);assert.equal(response.headers.get('location'),'/');
  const header=response.headers.get('set-cookie');
  assert.match(header,/HttpOnly/i);assert.match(header,/SameSite=Strict/i);assert.match(header,/Max-Age=31536000/i);
  const cookie=cookiePair(response);
  // Simulate a different request/browser session: only the retained cookie, no Basic header.
  response=await fetch(url+'/api/health',{headers:{cookie}});
  assert.equal(response.status,200);assert.equal(response.headers.get('www-authenticate'),null);
  response=await fetch(url+'/api/workspace',{method:'PUT',headers:{cookie,'content-type':'application/json',origin:'https://untrusted.example'},body:'{}'});
  assert.equal(response.status,403);
  response=await fetch(url+'/api/workspace',{method:'PUT',headers:{cookie,'content-type':'application/json'},body:'{}'});
  assert.equal(response.status,400);
  // Sessions can be revoked by rotating the already-configured password.
  process.env.DAYNOTE_PASSWORD=password+'changed';
  response=await fetch(url+'/api/health',{headers:{cookie}});assert.equal(response.status,401);
  // Hosted responses must use a persistent HTTPS-only, host-scoped cookie.
  process.env.VERCEL='1';process.env.DAYNOTE_PASSWORD=password;
  response=await fetch(url+'/api/health',{headers:{authorization:basic(password)}});
  const hostedCookie=response.headers.get('set-cookie');
  assert.match(hostedCookie,/^__Host-daynote_session=/);assert.match(hostedCookie,/; Secure/i);
  assert.match(hostedCookie,/Path=\//i);assert.doesNotMatch(hostedCookie,/Domain=/i);
  assert.match(hostedCookie,/HttpOnly/i);assert.match(hostedCookie,/SameSite=Strict/i);
  response=await fetch(url+'/api/health',{headers:{cookie:cookiePair(response)}});assert.equal(response.status,200);
  // Fail closed in production if the password is accidentally removed.
  delete process.env.DAYNOTE_PASSWORD;
  response=await fetch(url+'/api/health');assert.equal(response.status,503);
 }finally{
  await new Promise(resolve=>server.close(resolve));
  for(const key of ['DAYNOTE_PASSWORD','NODE_ENV','VERCEL']){
   if(previous[key]===undefined)delete process.env[key];else process.env[key]=previous[key];
  }
 }
});
