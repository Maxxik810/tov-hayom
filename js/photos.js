// The visitor's own photos of "הייתי כאן" (28.12.2026, ARCHITECTURE.md "שלי"). Only on this device:
// IndexedDB after the yes, otherwise only in memory until the page closes. Never sent anywhere.
// Every photo is drawn again on a canvas before it is kept, so its location and camera data are gone.
const DB = 'tov-hayom-photos';
const STORE = 'p';
const MAX_SIDE = 1024;
const memory = new Map();

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function run(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); resolve(req?.result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

// A picked file -> a clean JPEG as a data address (the page's rules allow data: images, not blob:)
export async function cleanPhoto(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * k);
  canvas.height = Math.round(bitmap.height * k);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return canvas.toDataURL('image/jpeg', 0.82);
}

export async function putPhoto(id, dataUrl, keep) {
  memory.set(id, dataUrl);
  if (!keep) return;
  try { await run('readwrite', s => s.put(dataUrl, id)); } catch { /* stays in memory */ }
}
export async function getPhoto(id) {
  if (memory.has(id)) return memory.get(id);
  try {
    const v = await run('readonly', s => s.get(id));
    if (typeof v === 'string' && v.startsWith('data:image/')) { memory.set(id, v); return v; }
  } catch { /* no storage */ }
  return null;
}
export async function clearPhotos() {
  memory.clear();
  try { await run('readwrite', s => s.clear()); } catch { /* nothing stored */ }
}
