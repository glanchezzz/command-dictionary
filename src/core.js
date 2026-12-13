export const LANGUAGES = Object.freeze(['js', 'ruby', 'html', 'css', 'bash']);
export const commandKey = record => `${record.lang}:${record.cmd.trim()}`;
export const normalizeText = text => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function validateCommands(records) {
  if (!Array.isArray(records) || records.length > 1000) throw new Error('La colección debe contener hasta 1000 comandos.');
  return records.map(record => {
    if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('Comando inválido.');
    for (const [field, maximum] of [['cmd', 2000], ['desc', 4000], ['example', 10000]]) {
      const value = record[field] ?? (field === 'example' ? '' : null);
      if (typeof value !== 'string' || value.length > maximum || (field !== 'example' && !value.trim())) throw new Error(`Campo inválido: ${field}.`);
    }
    if (!LANGUAGES.includes(record.lang)) throw new Error('Lenguaje no admitido.');
    return { cmd: record.cmd.trim(), desc: record.desc.trim(), lang: record.lang, example: record.example ?? '' };
  });
}

export function canonicalCatalog(records) {
  const unique = new Map();
  for (const record of records) {
    const key = commandKey(record);
    if (!unique.has(key)) unique.set(key, { ...record });
    else {
      const previous = unique.get(key);
      if (record.desc !== previous.desc && !previous.desc.includes(record.desc)) previous.desc += ` / ${record.desc}`;
      if (record.example && !previous.example.includes(record.example)) previous.example += `\n\n${record.example}`;
    }
  }
  return [...unique.values()];
}

export function searchCommands(records, query = '', language = '') {
  const terms = normalizeText(query.trim()).split(/\s+/).filter(Boolean);
  return records.filter(record => (!language || record.lang === language) && terms.every(term =>
    normalizeText(`${record.cmd} ${record.desc} ${record.example}`).includes(term)));
}

export function addCustomCommand(base, current, input) {
  if (current.length >= 1000) throw new Error('Alcanzaste el límite de 1000 comandos personales.');
  const record = validateCommands([input])[0];
  if ([...base, ...current].some(item => commandKey(item) === commandKey(record))) throw new Error('Ese comando ya existe en ese lenguaje.');
  return [...current, record];
}

export function readCustomCommands(storage) {
  try {
    const raw = storage.getItem('customCommands');
    return { commands: raw === null ? [] : validateCommands(JSON.parse(raw)), error: null };
  } catch {
    return { commands: [], error: 'No se pudieron leer los comandos personales. Los datos originales no se sobrescribirán.' };
  }
}

export function persistCustomCommands(storage, commands) {
  const valid = validateCommands(commands);
  storage.setItem('customCommands', JSON.stringify(valid));
  return valid;
}

export const MAX_FAVORITES = 2000;
export const MAX_FAVORITE_KEY_LENGTH = 2100;
export function validateFavorites(value) {
  if (!Array.isArray(value) || value.length > MAX_FAVORITES || value.some(key => typeof key !== 'string' || key.length > MAX_FAVORITE_KEY_LENGTH)) {
    throw new Error('Favoritos inválidos: máximo 2000 identificadores de hasta 2100 caracteres.');
  }
  return [...new Set(value)];
}
