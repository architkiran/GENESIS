import type { SaveData } from '../worker/protocol';
const DB_NAME='genesis-worlds';
function openDatabase():Promise<IDBDatabase> {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(DB_NAME,1);
    request.onupgradeneeded=()=>request.result.createObjectStore('saves');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(new Error('Local storage could not be opened. Use Export to keep a portable save.'));
    request.onblocked=()=>reject(new Error('Close other GENESIS tabs and try again.'));
  });
}
export async function writeSave(data:SaveData, slot:'current'|'autosave'='current') {
  const db=await openDatabase();
  try { await new Promise<void>((resolve,reject)=>{
    const tx=db.transaction('saves','readwrite'); const store=tx.objectStore('saves');
    const previous=store.get(slot);
    previous.onsuccess=()=>{if(previous.result)store.put(previous.result,slot==='current'?'previous':'previous-autosave');store.put(data,slot);};
    tx.oncomplete=()=>resolve();
    tx.onerror=()=>reject(new Error('Save failed. Your previous save is intact. Try exporting the world.'));
    tx.onabort=()=>reject(new Error('Save was interrupted. Your previous save is intact.'));
  }); } finally { db.close(); }
}
export async function readSave(slot:'current'|'autosave'='current'):Promise<unknown> {
  const db=await openDatabase();
  try{return await new Promise((resolve,reject)=>{
    const tx=db.transaction('saves','readonly');const request=tx.objectStore('saves').get(slot);
    request.onsuccess=()=>request.result?resolve(request.result):reject(new Error(slot==='current'?'No manual save yet. Save this world first or load an autosave.':'No autosave yet. Autosaves are created once a minute.'));
    request.onerror=()=>reject(new Error('Could not read the saved world.'));
  });}finally{db.close();}
}
