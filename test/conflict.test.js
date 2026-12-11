import test from 'node:test';
import assert from 'node:assert/strict';
import {readNotebook, persistNotebook, NOTEBOOK_KEY, NotebookConflictError} from '../src/notebook.js';
const one = {cmd:'one', desc:'First', lang:'js', example:''};
const two = {cmd:'two', desc:'Second', lang:'ruby', example:''};
function memory(values={}) {
  const map = new Map(Object.entries(values));
  let writes = 0;
  return {getItem:key=>map.get(key)??null, setItem:(key,value)=>{writes++;map.set(key,value);}, map, get writes(){return writes;}};
}
test('stale writer rejects every changed notebook without overwriting a newer complete state', () => {
  const store=memory();const first=readNotebook(store), second=readNotebook(store);
  persistNotebook(store,[one],['js:one'],first.snapshot);
  const raw=store.getItem(NOTEBOOK_KEY), writes=store.writes;
  assert.throws(()=>persistNotebook(store,[two],[],second.snapshot),NotebookConflictError);
  assert.equal(store.writes,writes);assert.equal(store.getItem(NOTEBOOK_KEY),raw);
  assert.deepEqual(readNotebook(store).commands,[one]);
});
test('legacy writes and migration by another tab both invalidate an old snapshot', () => {
  const store=memory({customCommands:JSON.stringify([one])});const before=readNotebook(store);
  store.map.set('customCommands',JSON.stringify([two]));
  assert.throws(()=>persistNotebook(store,[one],[],before.snapshot),NotebookConflictError);
  const latest=readNotebook(store);
  persistNotebook(store,latest.commands,[],latest.snapshot);
  assert.throws(()=>persistNotebook(store,[one],[],latest.snapshot),NotebookConflictError);
  assert.deepEqual(JSON.parse(store.getItem('customCommands')),[two]);
});
test('successful snapshot can be reused; blocked or quota-failed writes do not advance state', () => {
  const store=memory();const original=readNotebook(store);
  const saved=persistNotebook(store,[one],[],original.snapshot);
  assert.equal(saved.snapshot,readNotebook(store).snapshot);
  persistNotebook(store,[one],['js:one'],saved.snapshot);
  const before=store.getItem(NOTEBOOK_KEY), current=readNotebook(store);
  store.setItem=()=>{throw new Error('quota');};
  assert.throws(()=>persistNotebook(store,[two],[],current.snapshot),/quota/);
  assert.equal(store.getItem(NOTEBOOK_KEY),before);
  store.getItem=()=>{throw new Error('blocked');};
  assert.throws(()=>persistNotebook(store,[],[],current.snapshot),/blocked/);
});
test('cleared or corrupted external data invalidates writes and malformed state is read-only', () => {
  const store=memory();persistNotebook(store,[one],[]);const before=readNotebook(store);
  store.map.clear();
  assert.throws(()=>persistNotebook(store,[one],[],before.snapshot),NotebookConflictError);
  store.map.set(NOTEBOOK_KEY,'{broken');
  assert.throws(()=>persistNotebook(store,[one],[],before.snapshot),NotebookConflictError);
  assert.ok(readNotebook(store).error);assert.equal(store.writes,1);
  store.map.delete(NOTEBOOK_KEY);store.map.set('customCommands','{bad');
  assert.ok(readNotebook(store).error);assert.equal(store.getItem('customCommands'),'{bad');
});
