import test from 'node:test';
import assert from 'node:assert/strict';
import { paginate, PAGE_SIZE } from '../src/pagination.js';
import { searchCommands } from '../src/core.js';
const records = Array.from({length:1000}, (_, i) => ({cmd:`command${i}`, desc:'Comando', lang:i % 2 ? 'js':'ruby', example:''}));
test('pages bound a large notebook without duplicates or lost commands', () => {
  const combined = [];
  for (let page = 1; page <= 50; page++) {
    const result = paginate(records, page);
    assert.equal(result.items.length, PAGE_SIZE);
    assert.equal(result.from, (page-1)*20+1);
    assert.equal(result.to, page*20);
    combined.push(...result.items);
  }
  assert.deepEqual(combined, records);
});
test('empty and partial final pages report truthful ranges and disabled boundaries', () => {
  assert.deepEqual(paginate([], 10), {items:[],page:1,pages:1,total:0,from:0,to:0,hasPrevious:false,hasNext:false});
  const end = paginate(records.slice(0, 43), 3);
  assert.equal(end.items.length, 3); assert.equal(end.from,41); assert.equal(end.to,43);
  assert.equal(end.hasPrevious,true); assert.equal(end.hasNext,false);
  assert.equal(paginate(records,1).hasPrevious,false);
});
test('filtering or removing a page clamps the requested page and never mutates source', () => {
  const filtered = searchCommands(records,'command999','js');
  const result = paginate(filtered,50);
  assert.equal(result.page,1); assert.deepEqual(result.items,[records[999]]);
  assert.equal(paginate(records.slice(0,20),2).page,1);
  assert.equal(paginate(records,-3).page,1);
  assert.equal(paginate(records,Infinity).page,1);
  assert.equal(records.length,1000);
  assert.throws(()=>paginate(records,1,0),/Invalid/);
});
