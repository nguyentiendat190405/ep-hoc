// IndexedDB tối giản: gói đã nhập (JSON) và tài nguyên (Blob âm thanh/ảnh/PDF).
const DB = 'ep-hoc-kho';
let dbp = null;
function open() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, 2);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('packs')) d.createObjectStore('packs', { keyPath: 'packId' });
      if (!d.objectStoreNames.contains('assets')) d.createObjectStore('assets');
      if (!d.objectStoreNames.contains('chat')) d.createObjectStore('chat', { keyPath: 'id' });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function tx(store, mode, fn) {
  const d = await open();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode);
    const out = fn(t.objectStore(store));
    t.oncomplete = () => res(out && 'result' in out ? out.result : out);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  });
}
export const putPack = (p) => tx('packs', 'readwrite', (s) => s.put(p));
export const getAllPacks = () => tx('packs', 'readonly', (s) => s.getAll());
export const putAsset = (key, blob) => tx('assets', 'readwrite', (s) => s.put(blob, key));
export const getAsset = (key) => tx('assets', 'readonly', (s) => s.get(key));
export async function deletePack(packId) {
  await tx('packs', 'readwrite', (s) => s.delete(packId));
  const range = IDBKeyRange.bound(packId + '/', packId + '/￿');
  await tx('assets', 'readwrite', (s) => s.delete(range));
}
export const putChat = (rec) => tx('chat', 'readwrite', (s) => s.put(rec));
export const getAllChat = () => tx('chat', 'readonly', (s) => s.getAll());
export const deleteChat = (id) => tx('chat', 'readwrite', (s) => s.delete(id));
