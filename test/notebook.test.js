import test from 'node:test';
import assert from 'node:assert/strict';
import {readNotebook,persistNotebook,toggleFavorite,NOTEBOOK_KEY} from '../src/notebook.js';
const record={cmd:'each',desc:'Itera',lang:'ruby',example:'[].each {}'};
function memory(values={}){const map=new Map(Object.entries(values));return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value),map};}
test('migrates legacy commands lazily without altering the original key',()=>{
 const raw=JSON.stringify([record]);const store=memory({customCommands:raw});
 const legacy=readNotebook(store);assert.deepEqual(legacy.commands,[record]);assert.deepEqual(legacy.favorites,[]);
 assert.equal(store.getItem(NOTEBOOK_KEY),null);
 persistNotebook(store,legacy.commands,['ruby:each']);
 assert.equal(store.getItem('customCommands'),raw);assert.deepEqual(readNotebook(store).favorites,['ruby:each']);
});
test('favorites toggle without mutating caller state and survive reload',()=>{
 const original=['ruby:each'];assert.deepEqual(toggleFavorite(original,'ruby:each'),[]);assert.deepEqual(original,['ruby:each']);
 assert.deepEqual(toggleFavorite(original,'js:map()'),['ruby:each','js:map()']);
 const store=memory();persistNotebook(store,[record],original);assert.deepEqual(readNotebook(store).favorites,original);
});
test('single-write persistence leaves previous complete notebook intact on quota failure',()=>{
 const store=memory();persistNotebook(store,[record],[]);const before=store.getItem(NOTEBOOK_KEY);
 store.setItem=()=>{throw new Error('quota');};
 assert.throws(()=>persistNotebook(store,[],['ruby:each']),/quota/);assert.equal(store.getItem(NOTEBOOK_KEY),before);
});
test('malformed state and favorites are rejected without touching storage',()=>{
 const store=memory({[NOTEBOOK_KEY]:'{broken'});assert.ok(readNotebook(store).error);assert.equal(store.getItem(NOTEBOOK_KEY),'{broken');
 assert.throws(()=>persistNotebook(memory(),[record],[42]));
 assert.ok(readNotebook(undefined).error);
});
