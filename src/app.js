import {paginate} from './pagination.js';
import {editPersonalCommand,deletePersonalCommand} from './personal.js';
import { baseCommands } from './data.js';
import { commandKey, canonicalCatalog, searchCommands, addCustomCommand } from './core.js';

import {readNotebook,persistNotebook,toggleFavorite,NOTEBOOK_KEY,NotebookConflictError} from './notebook.js';
import {createBackup,parseBackup,MAX_BACKUP_BYTES} from './backup.js';

const base = canonicalCatalog(baseCommands);
let storage;
try { storage = window.localStorage; } catch { /* Reading remains usable without storage. */ }
let loaded = readNotebook(storage);
let custom = loaded.commands;
let favorites = loaded.favorites;
let editingKey = null;
let editingSource = null;
let currentPage = 1;
const byId = id => document.getElementById(id);
const status = message => { byId('appStatus').textContent = message; };
const text = (tag, className, content) => {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = content;
  return node;
};
const button = (label, action) => {
  const node = text('button', 'btn-primary', label);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
};

function refreshNotebook(announce = true) {
  const next = readNotebook(storage);
  const changed = next.snapshot !== loaded.snapshot || next.error !== loaded.error;
  loaded = next;
  custom = next.commands;
  favorites = next.favorites;
  if (changed) {
    render();
    if (announce) status(next.error || 'Cuaderno actualizado desde otra pestaña. Tu borrador se conserva.');
  } else if (announce) status(next.error || 'El cuaderno ya está actualizado. Tu borrador se conserva.');
}

function saveState(commands, nextFavorites = favorites, expectedSnapshot = loaded.snapshot) {
  if (loaded.error) throw new Error(loaded.error);
  try {
    const saved = persistNotebook(storage, commands, nextFavorites, expectedSnapshot);
    loaded = {...saved, error: null};
    custom = saved.commands;
    favorites = saved.favorites;
  } catch (error) {
    if (error instanceof NotebookConflictError) refreshNotebook(false);
    throw error;
  }
}

function showPanel(name) {
  for (const panel of document.querySelectorAll('.tab-content')) panel.style.display = panel.id === `${name}-tab` ? 'block' : 'none';
  for (const tab of document.querySelectorAll('.tab-btn')) {
    const active = tab.dataset.tab === name;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-pressed', String(active));
  }
}

function finishEditing() {
  editingKey = null;
  editingSource = null;
  for (const id of ['newCommand', 'newDesc', 'newExample']) byId(id).value = '';
  byId('saveCommand').textContent = 'Guardar comando';
  byId('cancelEdit').hidden = true;
  byId('editHint').textContent = 'Agrega un comando personal. El catálogo integrado se conserva.';
}

function startEditing(record) {
  // Do not discard an unfinished draft when switching to another result.
  if (['newCommand', 'newDesc', 'newExample'].some(id => byId(id).value) &&
      !window.confirm('¿Reemplazar el borrador actual por este comando?')) return;
  editingKey = commandKey(record);
  editingSource = JSON.stringify(record);
  byId('newCommand').value = record.cmd;
  byId('newDesc').value = record.desc;
  byId('newExample').value = record.example;
  byId('newLang').value = record.lang;
  byId('saveCommand').textContent = 'Guardar cambios';
  byId('cancelEdit').hidden = false;
  byId('editHint').textContent = 'Editando un comando personal. Sus favoritos se conservan al renombrarlo.';
  showPanel('add');
  byId('newCommand').focus();
}

async function copy(value) {
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(value);
    status('Comando copiado.');
  } catch { status('No se pudo copiar. Selecciona el comando y cópialo manualmente.'); }
}

function render() {
  const records = canonicalCatalog([...base, ...custom]);
  let results = searchCommands(records, byId('commandSearch').value, byId('languageFilter').value);
  if (byId('favoritesOnly').checked) results = results.filter(record => favorites.includes(commandKey(record)));
  const page = paginate(results, currentPage);
  currentPage = page.page;
  byId('resultCount').textContent = page.total;
  byId('pageSummary').textContent = `${page.from}–${page.to} de ${page.total} comandos · Página ${page.page} de ${page.pages}`;
  byId('previousPage').disabled = !page.hasPrevious;
  byId('nextPage').disabled = !page.hasNext;
  const target = byId('resultsList');
  target.replaceChildren();
  if (!results.length) target.append(text('p', 'no-results', 'No se encontraron comandos. Prueba otra búsqueda o lenguaje.'));
  for (const record of page.items) {
    const item = text('article', 'command-item', '');
    const heading = text('div', 'command-header', '');
    heading.append(text('h2', 'command-name', record.cmd), text('span', `command-lang lang-${record.lang}`, record.lang));
    item.append(heading, text('p', 'command-desc', record.desc));
    if (record.example) item.append(text('pre', 'command-example', record.example));
    const actions = text('div', 'command-actions', '');
    const copyButton = button('Copiar comando', () => copy(record.cmd));
    copyButton.setAttribute('aria-label', `Copiar comando: ${record.cmd}`);
    actions.append(copyButton);
    if (record.example) actions.append(button('Copiar ejemplo', () => copy(record.example)));
    if (custom.some(entry => commandKey(entry) === commandKey(record)) && !base.some(entry => commandKey(entry) === commandKey(record))) {
      const edit = button('Editar personal', () => startEditing(record));
      edit.setAttribute('aria-label', `Editar comando personal: ${record.cmd}`);
      actions.append(edit);
      const remove = button('Borrar personal', () => {
        const deleteSnapshot = loaded.snapshot;
        if (!window.confirm(`¿Borrar el comando personal ${record.cmd}?`)) return;
        try {
          const next = deletePersonalCommand(base, custom, favorites, commandKey(record));
          saveState(next.commands, next.favorites, deleteSnapshot);
          if (editingKey === commandKey(record)) finishEditing();
          render(); byId('commandSearch').focus(); status('Comando personal y su favorito borrados.');
        }
        catch (error) { status(error.message); }
      });
      remove.className = 'btn-danger';
      actions.append(remove);
    }
    const key = commandKey(record);
    const favorite = button(favorites.includes(key) ? 'Quitar favorito' : 'Guardar favorito', () => {
      try {
        if (loaded.error) throw new Error(loaded.error);
        const next = toggleFavorite(favorites, key);
        saveState(custom, next);
        render();
        status('Favoritos actualizados.');
        const replacement = [...document.querySelectorAll('[data-favorite-key]')].find(node => node.dataset.favoriteKey === key);
        (replacement || byId('favoritesOnly')).focus();
      } catch (error) { status(error.message || 'No se guardó el favorito. Revisa el almacenamiento del navegador.'); }
    });
    favorite.dataset.favoriteKey = key;
    favorite.setAttribute('aria-pressed', String(favorites.includes(key)));
    favorite.setAttribute('aria-label', `Favorito: ${record.cmd}`);
    actions.append(favorite);
    item.append(actions);
    target.append(item);
  }
}

function resetResults() { currentPage = 1; render(); }
byId('commandSearch').addEventListener('input', resetResults);
byId('languageFilter').addEventListener('change', resetResults);
byId('favoritesOnly').addEventListener('change', resetResults);
function turnPage(delta) {
  currentPage += delta;
  render();
  byId('resultsHeading').focus();
  byId('resultsHeading').scrollIntoView({block:'nearest'});
}
byId('previousPage').addEventListener('click', () => turnPage(-1));
byId('nextPage').addEventListener('click', () => turnPage(1));
byId('add-tab').addEventListener('submit', event => {
  event.preventDefault();
  try {
    const input = { cmd: byId('newCommand').value, desc: byId('newDesc').value, example: byId('newExample').value, lang: byId('newLang').value };
    const wasEditing = editingKey !== null;
    if (wasEditing && JSON.stringify(custom.find(record => commandKey(record) === editingKey)) !== editingSource) {
      throw new Error('El comando original cambió o se borró en otra pestaña. Tu borrador se conserva; copia lo necesario y cancela para volver a editar la versión actual.');
    }
    const next = wasEditing ? editPersonalCommand(base, custom, favorites, editingKey, input)
      : {commands: addCustomCommand(base, custom, input), favorites};
    saveState(next.commands, next.favorites);
    finishEditing();
    render(); status(wasEditing ? 'Comando personal actualizado.' : 'Comando personal guardado.');
  } catch (error) { status(error.message); }
});
byId('cancelEdit').addEventListener('click', () => {
  finishEditing(); byId('newCommand').focus(); status('Edición cancelada. No se guardó ningún cambio.');
});
for (const tab of document.querySelectorAll('.tab-btn')) {
  tab.addEventListener('click', () => showPanel(tab.dataset.tab));
}
showPanel('search');
render();
if (loaded.error) status(loaded.error);

byId('exportBackup').addEventListener('click', () => {
  try {
    if (loaded.error) throw new Error(loaded.error);
    const content = createBackup(custom, favorites);
    const url = URL.createObjectURL(new Blob([content], {type:'application/json;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = `command-dictionary-${new Date().toISOString().slice(0,10)}.json`;
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    status('Copia descargada. Guárdala antes de cambiar de navegador o dispositivo.');
  } catch (error) { status(error.message); }
});
byId('importBackup').addEventListener('change', async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    if (loaded.error) throw new Error(loaded.error);
    if (file.size > MAX_BACKUP_BYTES) throw new Error('La copia supera el límite de 1 MiB.');
    const content = await file.text();
    const importSnapshot = loaded.snapshot;
    const result = parseBackup(content, base, custom, favorites);
    if (!window.confirm(`¿Importar ${result.added} comandos nuevos y combinar favoritos? Se omitirán ${result.skipped} duplicados. Los comandos existentes se conservan.`)) return;
    saveState(result.customCommands, result.favorites, importSnapshot);
    render();status(`Importación completada: ${result.added} comandos nuevos; ${result.skipped} duplicados omitidos.`);
  } catch (error) { status(`No se importó ningún cambio. ${error.message}`); }
  finally { event.target.value = ''; }
});
byId('refreshNotebook').addEventListener('click', () => refreshNotebook());
window.addEventListener('storage', event => {
  if (event.storageArea === storage && (event.key === null || event.key === NOTEBOOK_KEY || event.key === 'customCommands')) {
    refreshNotebook();
  }
});
