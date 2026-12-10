import { commandKey, validateCommands } from "./core.js";

export const MAX_BACKUP_BYTES = 1024 * 1024;
export const MAX_CUSTOM_COMMANDS = 1000;

function assertCommandLimit(commands) {
  if (!Array.isArray(commands) || commands.length > MAX_CUSTOM_COMMANDS) {
    throw new Error("La copia debe contener como máximo 1000 comandos personalizados.");
  }
}

function validateFavorites(favorites) {
  if (!Array.isArray(favorites) || favorites.some((id) => typeof id !== "string")) {
    throw new Error("Los favoritos deben ser una lista de identificadores de texto.");
  }
  return [...new Set(favorites)];
}

function assertSize(text) {
  if (typeof text !== "string") {
    throw new Error("La copia de seguridad debe ser texto JSON.");
  }
  if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES) {
    throw new Error("La copia de seguridad supera el límite de 1 MiB.");
  }
}

export function createBackup(customCommands, favorites) {
  assertCommandLimit(customCommands);
  const commands = validateCommands(customCommands);
  const text = JSON.stringify({
    version: 1,
    customCommands: commands,
    favorites: validateFavorites(favorites),
  }, null, 2);
  assertSize(text);
  return text;
}

export function parseBackup(text, baseCatalog, currentCustom, currentFavorites) {
  assertSize(text);
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error("No se pudo leer el archivo JSON de la copia de seguridad.");
  }

  // Original releases exported a raw command array. It has no favorite data.
  if (Array.isArray(payload)) {
    payload = { version: 1, customCommands: payload, favorites: [] };
  }
  if (payload === null || typeof payload !== "object" || payload.version !== 1) {
    throw new Error("Formato o versión de copia de seguridad no compatible.");
  }
  assertCommandLimit(payload.customCommands);
  const importedCommands = validateCommands(payload.customCommands);
  const importedFavorites = validateFavorites(payload.favorites);
  assertCommandLimit(currentCustom);
  const existingCommands = validateCommands(currentCustom);
  const baseline = validateCommands(baseCatalog);
  const existingFavorites = validateFavorites(currentFavorites);

  // Validate the complete payload before constructing a result. This module
  // never writes to storage or mutates any caller-owned arrays or records.
  const customCommands = [...existingCommands];
  const knownIds = new Set([...baseline, ...existingCommands].map(commandKey));
  let added = 0;
  let skipped = 0;
  for (const command of importedCommands) {
    const id = commandKey(command);
    if (knownIds.has(id)) {
      skipped += 1;
      continue;
    }
    customCommands.push(command);
    knownIds.add(id);
    added += 1;
  }
  assertCommandLimit(customCommands);

  const favorites = [...new Set([
    ...existingFavorites,
    ...importedFavorites.filter((id) => knownIds.has(id)),
  ])];
  return { customCommands, favorites, added, skipped };
}
