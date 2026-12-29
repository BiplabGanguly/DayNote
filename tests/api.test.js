import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../server/app.js';
test('private API rejects unauthorized requests and invalid writes',async()=>{
 const original=process.env.DAYNOTE_PASSWORD;
 process.env.DAYNOTE_PASSWORD='test-only-private-passphrase-42';
 const server=app.listen(0,'127.0.0.1');
 await new Promise(resolve=>server.once('listening',resolve));
 const url='http://127.0.0.1:'+server.address().port;
 const authorization='Basic '+Buffer.from('daynote:'+process.env.DAYNOTE_PASSWORD).toString('base64');
 try{
  let response=await fetch(url+'/api/health');assert.equal(response.status,401);assert.ok(response.headers.get('www-authenticate').startsWith('Basic'));
  response=await fetch(url+'/api/health',{headers:{authorization}});assert.equal(response.status,200);
  response=await fetch(url+'/api/workspace',{method:'PUT',headers:{authorization,'content-type':'application/json',origin:'https://untrusted.example'},body:'{}'});assert.equal(response.status,403);
  response=await fetch(url+'/api/workspace',{method:'PUT',headers:{authorization,'content-type':'application/json'},body:'{}'});assert.equal(response.status,400);
 }finally{await new Promise(resolve=>server.close(resolve));if(original===undefined)delete process.env.DAYNOTE_PASSWORD;else process.env.DAYNOTE_PASSWORD=original;}
});
