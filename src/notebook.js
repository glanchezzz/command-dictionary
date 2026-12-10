import {validateCommands,readCustomCommands} from './core.js';
export const NOTEBOOK_KEY='commandDictionaryState';
function validateFavorites(value){
 if(!Array.isArray(value)||value.length>2000||value.some(key=>typeof key!=='string'||key.length>2100))throw new Error('Favoritos inválidos.');
 return [...new Set(value)];
}
export function readNotebook(storage){
 try{
  const raw=storage.getItem(NOTEBOOK_KEY);
  if(raw===null){const legacy=readCustomCommands(storage);return {...legacy,favorites:[]};}
  const state=JSON.parse(raw);
  if(!state||state.version!==1)throw new Error('Versión no admitida.');
  return {commands:validateCommands(state.customCommands),favorites:validateFavorites(state.favorites),error:null};
 }catch{return {commands:[],favorites:[],error:'No se pudo leer el cuaderno local. Los datos originales se conservaron; no se guardarán cambios.'};}
}
export function persistNotebook(storage,commands,favorites){
 const state={version:1,customCommands:validateCommands(commands),favorites:validateFavorites(favorites)};
 // One localStorage write commits commands and favorites together or leaves the old value intact.
 storage.setItem(NOTEBOOK_KEY,JSON.stringify(state));
 return {commands:state.customCommands,favorites:state.favorites};
}
export function toggleFavorite(favorites,key){
 const valid=validateFavorites(favorites);
 return valid.includes(key)?valid.filter(item=>item!==key):validateFavorites([...valid,key]);
}
