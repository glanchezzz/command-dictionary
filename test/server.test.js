import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from '../server.mjs';
test('local server serves modules and refuses repository or runtime files',async()=>{
 const server=createServer().listen(0,'127.0.0.1');await once(server,'listening');
 try{
  const origin=`http://127.0.0.1:${server.address().port}`;
  const page=await fetch(origin);assert.equal(page.status,200);assert.match(await page.text(),/Diccionario de Comandos/);
  const module=await fetch(origin+'/src/core.js');assert.match(module.headers.get('content-type'),/javascript/);
  for(const file of ['/.git/config','/tmp/state.json','/%2e%2e%2fREADME.md'])assert.equal((await fetch(origin+file)).status,404);
  assert.equal((await fetch(origin,{method:'POST'})).status,405);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
