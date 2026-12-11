import { validateCommands, readCustomCommands } from './core.js';
export const NOTEBOOK_KEY = 'commandDictionaryState';

export class NotebookConflictError extends Error {
  constructor() {
    super('El cuaderno cambió en otra pestaña. Revisa los datos actualizados antes de volver a guardar; tu borrador se conserva.');
    this.name = 'NotebookConflictError';
  }
}

function validateFavorites(value) {
  if (!Array.isArray(value) || value.length > 2000 || value.some(key => typeof key !== 'string' || key.length > 2100)) {
    throw new Error('Favoritos inválidos.');
  }
  return [...new Set(value)];
}

function capture(storage) {
  const raw = storage.getItem(NOTEBOOK_KEY);
  // Before migration, the legacy value is the authoritative notebook too.
  const legacy = raw === null ? storage.getItem('customCommands') : null;
  return { raw, legacy, snapshot: JSON.stringify([raw, legacy]) };
}

export function readNotebook(storage) {
  try {
    const source = capture(storage);
    if (source.raw === null) {
      const legacy = readCustomCommands({ getItem: () => source.legacy });
      return { ...legacy, favorites: [], snapshot: source.snapshot };
    }
    const state = JSON.parse(source.raw);
    if (!state || state.version !== 1) throw new Error('Versión no admitida.');
    return { commands: validateCommands(state.customCommands), favorites: validateFavorites(state.favorites), error: null, snapshot: source.snapshot };
  } catch {
    return { commands: [], favorites: [], snapshot: null, error: 'No se pudo leer el cuaderno local. Los datos originales se conservaron; no se guardarán cambios.' };
  }
}

export function persistNotebook(storage, commands, favorites, expectedSnapshot) {
  const state = {version: 1, customCommands: validateCommands(commands), favorites: validateFavorites(favorites)};
  const raw = JSON.stringify(state);
  // Optimistic stale-tab detection, immediately before the single write.
  // localStorage has no atomic compare-and-swap: this is not a simultaneous-writer lock.
  if (expectedSnapshot !== undefined && capture(storage).snapshot !== expectedSnapshot) throw new NotebookConflictError();
  storage.setItem(NOTEBOOK_KEY, raw);
  return { commands: state.customCommands, favorites: state.favorites, snapshot: JSON.stringify([raw, null]) };
}

export function toggleFavorite(favorites, key) {
  const valid = validateFavorites(favorites);
  return valid.includes(key) ? valid.filter(item => item !== key) : validateFavorites([...valid, key]);
}
