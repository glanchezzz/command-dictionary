import test from 'node:test';
import assert from 'node:assert/strict';
import { baseCommands } from '../src/data.js';
import { canonicalCatalog, commandKey, searchCommands, validateCommands, addCustomCommand, readCustomCommands, persistCustomCommands } from '../src/core.js';
const record = {cmd:'querySelector()',desc:'Selecciona elementos',lang:'js',example:'document.querySelector(".café");'};
test('preserves the existing multilingual catalog and merges duplicate examples',()=>{
  assert.ok(baseCommands.length>100);
  assert.deepEqual([...new Set(baseCommands.map(x=>x.lang))].sort(),['bash','css','html','js','ruby']);
  const records=canonicalCatalog([{...record,example:'one'}, {...record,example:'two'}]);
  assert.equal(records.length,1); assert.match(records[0].example,/one/); assert.match(records[0].example,/two/);
});
test('search combines accent-insensitive terms, examples, punctuation and language',()=>{
 assert.equal(searchCommands([record],'CAFE selecciona','js').length,1);
 assert.equal(searchCommands([record],'querySelector()').length,1);
 assert.equal(searchCommands([record],'no existe').length,0);
 assert.equal(searchCommands([record],'','ruby').length,0);
 assert.equal(searchCommands([{...record,cmd:'x%_[]'}],'%_[]').length,1);
});
test('custom validation rejects duplicate identities and malformed data without mutating inputs',()=>{
 const current=[];
 assert.throws(()=>addCustomCommand([record],current,record),/ya existe/);
 assert.equal(current.length,0);
 for(const bad of [null,{},[null],[{...record,lang:'unknown'}],[{...record,cmd:''}],[{...record,desc:42}]]) assert.throws(()=>validateCommands(bad));
 const added=addCustomCommand([],current,record); assert.equal(added.length,1); assert.equal(commandKey(added[0]),'js:querySelector()');
});
test('corrupt or inaccessible legacy storage does not overwrite source data',()=>{
 let writes=0; const storage={getItem:()=>'{broken',setItem:()=>writes++};
 assert.ok(readCustomCommands(storage).error); assert.equal(writes,0);
 assert.ok(readCustomCommands(undefined).error);
 assert.deepEqual(readCustomCommands({getItem:()=>JSON.stringify([record])}).commands,[record]);
 assert.throws(()=>persistCustomCommands({setItem:()=>{throw new Error('quota')}},[record]),/quota/);
});
