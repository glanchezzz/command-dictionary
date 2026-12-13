import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { baseCommands } from '../src/data.js';
import { canonicalCatalog, commandKey } from '../src/core.js';
import { createBackup, parseBackup } from '../src/backup.js';
import { readNotebook, persistNotebook } from '../src/notebook.js';
import { editPersonalCommand, deletePersonalCommand } from '../src/personal.js';

const fixtureText = readFileSync(new URL('../docs/demo-backup.json', import.meta.url), 'utf8');

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

function frozenBase() {
  return Object.freeze(canonicalCatalog(baseCommands).map(record => Object.freeze(record)));
}

function saveAndReload(storage, state, snapshot) {
  persistNotebook(storage, state.commands ?? state.customCommands, state.favorites, snapshot);
  const restored = readNotebook(storage);
  assert.equal(restored.error, null);
  return restored;
}

test('demo fixture has three distinct personal commands, multiline examples, and known favorites', () => {
  const base = frozenBase();
  const imported = parseBackup(fixtureText, base, [], []);
  assert.equal(imported.added, 3);
  assert.equal(imported.skipped, 0);
  assert.equal(new Set(imported.customCommands.map(commandKey)).size, 3);
  const baseKeys = new Set(base.map(commandKey));
  for (const record of imported.customCommands) {
    assert.ok(!baseKeys.has(commandKey(record)), 'Demo command must not replace a built-in identity');
    assert.ok(record.example.includes('\n'), 'Demo examples should exercise multiline persistence');
    assert.match(record.desc, /ficticio/);
  }
  assert.equal(imported.favorites.length, 3);
  const knownKeys = new Set([...base, ...imported.customCommands].map(commandKey));
  assert.ok(imported.favorites.every(id => knownKeys.has(id)));
});

test('demo import, reload, rename, delete and fresh backup restore preserve the built-in catalog', () => {
  const sourceBefore = structuredClone(baseCommands);
  const base = frozenBase();
  const baseBefore = structuredClone(base);
  const storage = memoryStorage();
  const empty = readNotebook(storage);
  const imported = parseBackup(fixtureText, base, empty.commands, empty.favorites);
  let state = saveAndReload(storage, imported, empty.snapshot);
  assert.deepEqual(state.commands, imported.customCommands);
  assert.deepEqual(state.favorites, imported.favorites);

  const original = state.commands.find(record => record.lang === 'js');
  const originalKey = commandKey(original);
  const replacement = { ...original, cmd: 'demoResumenPostulacionesPorEmpresa()' };
  const replacementKey = commandKey(replacement);
  const edited = editPersonalCommand(base, state.commands, state.favorites, originalKey, replacement);
  state = saveAndReload(storage, edited, state.snapshot);
  assert.ok(!state.commands.some(record => commandKey(record) === originalKey));
  assert.ok(state.commands.some(record => commandKey(record) === replacementKey));
  assert.ok(!state.favorites.includes(originalKey));
  assert.equal(state.favorites.filter(id => id === replacementKey).length, 1);

  const rubyKey = commandKey(state.commands.find(record => record.lang === 'ruby'));
  assert.ok(state.favorites.includes(rubyKey));
  const deleted = deletePersonalCommand(base, state.commands, state.favorites, rubyKey);
  state = saveAndReload(storage, deleted, state.snapshot);
  assert.equal(state.commands.length, 2);
  assert.ok(!state.commands.some(record => commandKey(record) === rubyKey));
  assert.ok(!state.favorites.includes(rubyKey));
  assert.ok(state.favorites.includes('js:addEventListener'));
  assert.ok(state.favorites.includes(replacementKey));

  const exported = createBackup(state.commands, state.favorites);
  assert.equal(JSON.parse(exported).customCommands.length, 2, 'Backups contain personal commands only');
  const freshStorage = memoryStorage();
  const fresh = readNotebook(freshStorage);
  const restoredImport = parseBackup(exported, base, fresh.commands, fresh.favorites);
  assert.equal(restoredImport.added, 2);
  assert.equal(restoredImport.skipped, 0);
  const restored = saveAndReload(freshStorage, restoredImport, fresh.snapshot);
  assert.deepEqual(restored.commands, state.commands);
  assert.deepEqual(restored.favorites, state.favorites);
  assert.equal(canonicalCatalog([...base, ...restored.commands]).length, base.length + 2);
  assert.deepEqual(base, baseBefore);
  assert.deepEqual(baseCommands, sourceBefore);
  assert.throws(() => editPersonalCommand(base, restored.commands, restored.favorites, commandKey(base[0]), replacement), /integrado/);
  assert.throws(() => deletePersonalCommand(base, restored.commands, restored.favorites, commandKey(base[0])), /integrado/);
});

test('importing the demo fixture repeatedly is idempotent after persistence', () => {
  const base = frozenBase();
  const storage = memoryStorage();
  const empty = readNotebook(storage);
  const first = parseBackup(fixtureText, base, empty.commands, empty.favorites);
  const state = saveAndReload(storage, first, empty.snapshot);
  const repeated = parseBackup(fixtureText, base, state.commands, state.favorites);
  assert.equal(repeated.added, 0);
  assert.equal(repeated.skipped, 3);
  assert.deepEqual(repeated.customCommands, state.commands);
  assert.deepEqual(repeated.favorites, state.favorites);
  const restored = saveAndReload(storage, repeated, state.snapshot);
  assert.deepEqual(restored.commands, state.commands);
  assert.deepEqual(restored.favorites, state.favorites);
});
