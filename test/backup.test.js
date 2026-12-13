import test from "node:test";
import assert from "node:assert/strict";
import { createBackup, parseBackup, MAX_BACKUP_BYTES } from "../src/backup.js";
import { commandKey } from "../src/core.js";

const command = (cmd, extra = {}) => ({
  cmd,
  desc: "Descripción de prueba",
  lang: "bash",
  example: `${cmd} --help`,
  ...extra,
});
const backup = (commands, favorites = []) => JSON.stringify({
  version: 1, customCommands: commands, favorites,
});

test("backup round trip preserves injection-looking strings as inert data", () => {
  const injection = '<img src=x onerror="alert(1)">';
  const record = command("printf", { desc: injection, example: "</script><script>alert(1)</script>" });
  const id = commandKey(record);
  const text = createBackup([record], [id, id]);
  const serialized = JSON.parse(text);
  assert.equal(serialized.version, 1);
  assert.deepEqual(serialized.customCommands, [record]);
  assert.deepEqual(serialized.favorites, [id]);
  const restored = parseBackup(text, [], [], []);
  assert.deepEqual(restored, { customCommands: [record], favorites: [id], added: 1, skipped: 0 });
});

test("merge keeps baseline and current commands and skips duplicate identities", () => {
  const baseline = command("git status");
  const existing = command("git log");
  const novel = command("git diff");
  const input = [
    command("git status", { desc: "Attempted baseline replacement" }),
    command("git log", { desc: "Attempted custom replacement" }),
    novel,
    command("git diff", { desc: "Duplicate imported command" }),
  ];
  const current = Object.freeze([Object.freeze(existing)]);
  const catalog = Object.freeze([Object.freeze(baseline)]);
  const favorites = Object.freeze([commandKey(existing)]);
  const result = parseBackup(backup(input), catalog, current, favorites);
  assert.deepEqual(result.customCommands, [existing, novel]);
  assert.deepEqual(result.favorites, favorites);
  assert.equal(result.added, 1);
  assert.equal(result.skipped, 3);
  assert.deepEqual(current, [existing]);
  assert.deepEqual(catalog, [baseline]);
  assert.notEqual(result.customCommands, current);
});

test("import favorites are deduplicated and limited to known IDs without dropping existing favorites", () => {
  const baseline = command("git status");
  const novel = command("git diff");
  const oldFavorite = "legacy:kept-existing-favorite";
  const result = parseBackup(backup([novel], [
    commandKey(baseline), commandKey(novel), commandKey(novel), "bash:unknown-command",
  ]), [baseline], [], [oldFavorite]);
  assert.deepEqual(result.favorites, [oldFavorite, commandKey(baseline), commandKey(novel)]);
});

test("legacy command arrays import without removing current favorites", () => {
  const record = command("puts", { lang: "ruby" });
  const result = parseBackup(JSON.stringify([record]), [], [], ["bash:git status"]);
  assert.deepEqual(result.customCommands, [record]);
  assert.deepEqual(result.favorites, ["bash:git status"]);
  assert.equal(result.added, 1);
});

test("malformed JSON, unsupported versions, invalid shapes and favorite types reject before changes", () => {
  const existing = [command("git log")];
  const favorites = [commandKey(existing[0])];
  const original = structuredClone({ existing, favorites });
  for (const text of [
    "not JSON", "null", "42", '"string"', "{}",
    JSON.stringify({ version: 2, customCommands: [], favorites: [] }),
    JSON.stringify({ version: "1", customCommands: [], favorites: [] }),
    JSON.stringify({ version: 1, customCommands: {}, favorites: [] }),
    JSON.stringify({ version: 1, customCommands: [], favorites: "bash:git log" }),
    JSON.stringify({ version: 1, customCommands: [], favorites: [null] }),
    JSON.stringify({ version: 1, customCommands: [], favorites: [1] }),
    backup([command("invalid", { lang: "python" })]),
    backup([command("invalid", { desc: 1 })]),
    backup([null]),
  ]) {
    assert.throws(() => parseBackup(text, [], existing, favorites), undefined, text);
    assert.deepEqual({ existing, favorites }, original);
  }
  assert.throws(() => parseBackup({}, [], existing, favorites));
});

test("UTF-8 size limit counts bytes rather than JavaScript characters", () => {
  const oversized = "ñ".repeat(MAX_BACKUP_BYTES / 2 + 1);
  assert.ok(oversized.length < MAX_BACKUP_BYTES);
  assert.throws(() => parseBackup(oversized, [], [], []), /1 MiB/);
});

test("command count limits reject both oversized imports and oversized merged results", () => {
  const thousand = Array.from({ length: 1000 }, (_, index) => command(`command-${index}`));
  assert.throws(() => parseBackup(backup([...thousand, command("extra")]), [], [], []), /1000/);
  assert.throws(() => parseBackup(backup([command("extra")]), [], thousand, []), /1000/);
  assert.throws(() => createBackup([...thousand, command("extra")], []), /1000/);
});

test("export validates favorite types and output size", () => {
  assert.throws(() => createBackup([], [123]));
  assert.throws(() => createBackup([], "not-an-array"));
  // Many valid favorite strings can exceed the output cap without requiring
  // oversized command fields that the core validator would reject first.
  assert.throws(() => createBackup([], Array.from({ length: 1200 }, (_, index) => `${index}:${"x".repeat(900)}`)), /1 MiB/);
});

test('backup limits agree with notebook storage before import is confirmed', () => {
  for (const favorites of [Array.from({length:2001}, (_,i)=>`bash:${i}`), ['x'.repeat(2101)]]) {
    assert.throws(()=>parseBackup(backup([], favorites), [], [], []), /Favoritos inválidos/);
    assert.throws(()=>createBackup([], favorites), /Favoritos inválidos/);
  }
  const current = Array.from({length:2000}, (_,i)=>`kept:${i}`);
  const novel = command('demo-new');
  assert.throws(()=>parseBackup(backup([novel], [commandKey(novel)]), [], [], current), /Favoritos inválidos/);
  assert.equal(current.length,2000);
});
