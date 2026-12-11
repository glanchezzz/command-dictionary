import { commandKey, validateCommands } from './core.js';

function editableIndex(base, commands, key) {
  if (base.some(record => commandKey(record) === key)) throw new Error('El catálogo integrado no se puede modificar.');
  const index = commands.findIndex(record => commandKey(record) === key);
  if (index < 0) throw new Error('El comando ya no existe. Cancela la edición y vuelve a buscarlo.');
  if (commands.filter(record => commandKey(record) === key).length !== 1) throw new Error('Hay comandos duplicados con esa identidad; conserva una copia de seguridad antes de resolverlos.');
  return index;
}

export function editPersonalCommand(base, commands, favorites, key, input) {
  const index = editableIndex(base, commands, key);
  const record = validateCommands([input])[0];
  const nextKey = commandKey(record);
  if ([...base, ...commands.filter((_, i) => i !== index)].some(entry => commandKey(entry) === nextKey)) {
    throw new Error('Ese comando ya existe en ese lenguaje.');
  }
  return {
    commands: commands.map((entry, i) => i === index ? record : entry),
    favorites: [...new Set(favorites.map(id => id === key ? nextKey : id))],
  };
}

export function deletePersonalCommand(base, commands, favorites, key) {
  editableIndex(base, commands, key);
  return { commands: commands.filter(entry => commandKey(entry) !== key), favorites: favorites.filter(id => id !== key) };
}
