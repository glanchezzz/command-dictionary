import test from 'node:test';
import assert from 'node:assert/strict';
import { editPersonalCommand, deletePersonalCommand } from '../src/personal.js';
import { persistNotebook, readNotebook } from '../src/notebook.js';
const old = {cmd:'old()', desc:'Original', lang:'js', example:'old();'};
const other = {cmd:'other', desc:'Other', lang:'ruby', example:''};
test('renaming and changing language migrates favorites without modifying inputs', () => {
  const commands = [old, other], favorites = ['js:old()', 'ruby:other', 'bash:new'];
  const next = editPersonalCommand([], commands, favorites, 'js:old()', {...old, cmd:' new ', lang:'bash'});
  assert.equal(next.commands[0].cmd, 'new');
  assert.deepEqual(next.favorites, ['bash:new', 'ruby:other']);
  assert.deepEqual(commands, [old, other]);
  assert.deepEqual(favorites, ['js:old()', 'ruby:other', 'bash:new']);
});
test('description edits preserve identity and favorite; duplicates, stale and built-in edits reject', () => {
  const updated = editPersonalCommand([], [old, other], ['js:old()'], 'js:old()', {...old, desc:'Revised'});
  assert.equal(updated.commands[0].desc, 'Revised');
  assert.deepEqual(updated.favorites, ['js:old()']);
  assert.throws(() => editPersonalCommand([], [old, other], [], 'js:old()', other), /ya existe/);
  assert.throws(() => editPersonalCommand([other], [old], [], 'js:old()', other), /ya existe/);
  assert.throws(() => editPersonalCommand([], [], [], 'js:old()', old), /ya no existe/);
  assert.throws(() => editPersonalCommand([old], [old], [], 'js:old()', old), /integrado/);
  assert.throws(() => editPersonalCommand([], [old], [], 'js:old()', {...old, desc:''}), /inválido/);
});
test('delete removes its favorite but preserves other commands and refuses built-in deletion', () => {
  const next = deletePersonalCommand([], [old, other], ['js:old()', 'ruby:other'], 'js:old()');
  assert.deepEqual(next, {commands:[other], favorites:['ruby:other']});
  assert.throws(() => deletePersonalCommand([old], [old], [], 'js:old()'), /integrado/);
  assert.throws(() => deletePersonalCommand([], [], [], 'missing'), /ya no existe/);
});
test('edited command and migrated favorite persist together; quota failure preserves original', () => {
  let raw = null;
  const storage = {getItem:()=>raw, setItem:(_, value)=>{raw=value;}};
  persistNotebook(storage, [old], ['js:old()']);
  const next = editPersonalCommand([], [old], ['js:old()'], 'js:old()', other);
  const before = raw;
  storage.setItem = () => {throw new Error('quota');};
  assert.throws(() => persistNotebook(storage, next.commands, next.favorites), /quota/);
  assert.equal(raw, before);
  assert.deepEqual(readNotebook(storage).commands, [old]);
});

test('ambiguous legacy identities reject rather than editing multiple commands', () => {
  assert.throws(() => editPersonalCommand([], [old, {...old, desc:'Duplicate'}], [], 'js:old()', other), /duplicados/);
  assert.throws(() => deletePersonalCommand([], [old, old], [], 'js:old()'), /duplicados/);
});
test('editing at capacity is allowed and special strings remain data', () => {
  const commands = Array.from({length:1000}, (_, i) => ({...old, cmd:`command${i}`}));
  const result = editPersonalCommand([], commands, ['js:command0'], 'js:command0', {...old, cmd:'__proto__', example:'<script>bad()</script>'});
  assert.equal(result.commands.length, 1000);
  assert.equal(result.commands[0].example, '<script>bad()</script>');
  assert.deepEqual(result.favorites, ['js:__proto__']);
});
