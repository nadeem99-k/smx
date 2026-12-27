const DB_NAME = 'bra_studio_history';
const DB_VERSION = 1;
const STORE_NAME = 'images';

const MIME_TO_EXT = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

function isBrowser() {
  return typeof window !== 'undefined' && typeof indexedDB !== 'undefined';
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (!isBrowser()) {
      reject(new Error('IndexedDB is not available.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open history database.'));
  });
}

function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function dataUriToBlob(dataUri) {
  const match = dataUri.match(/^data:([^;]+);base64,(.+)$/s);
  if (!match) {
    throw new Error('Unsupported data URI format.');
  }
  const mimeType = match[1].trim().toLowerCase() || 'image/png';
  const binary = atob(match[2].replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

async function imageSourceToBlob(imageSource, fallbackSource) {
  if (typeof imageSource !== 'string' || !imageSource.trim()) {
    throw new Error('Invalid image source.');
  }

  if (imageSource.startsWith('data:')) {
    return dataUriToBlob(imageSource);
  }

  try {
    const response = await fetch(imageSource);
    if (!response.ok) {
      throw new Error(`Failed to read generated image (${response.status}).`);
    }
    return await response.blob();
  } catch (err) {
    if (fallbackSource && fallbackSource !== imageSource) {
      if (fallbackSource.startsWith('data:')) {
        return dataUriToBlob(fallbackSource);
      }
      const fallbackRes = await fetch(fallbackSource);
      if (!fallbackRes.ok) {
        throw new Error(`Failed to read generated image (${fallbackRes.status}).`);
      }
      return await fallbackRes.blob();
    }
    throw err;
  }
}

export async function saveClientHistoryItem({
  id,
  imageSource,
  fallbackImageSource,
  mode,
  model,
  prompt,
  createdAt,
  serverSaved = false,
}) {
  if (!isBrowser()) return null;

  const blob = await imageSourceToBlob(imageSource, fallbackImageSource);
  const mimeType = blob.type || 'image/png';
  const ext = MIME_TO_EXT[mimeType.toLowerCase()] || 'png';
  const itemId = id || generateId();
  const record = {
    id: itemId,
    blob,
    ext,
    mimeType,
    mode: String(mode || ''),
    model: String(model || ''),
    prompt: String(prompt || '').trim(),
    sizeBytes: blob.size || 0,
    createdAt: createdAt || new Date().toISOString(),
    serverSaved: Boolean(serverSaved),
    storage: 'local',
  };

  const db = await openDb();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to save image to browser history.'));
      tx.onabort = () => reject(tx.error || new Error('Browser history save aborted.'));
    });
  } finally {
    db.close();
  }

  return {
    id: record.id,
    ext: record.ext,
    mimeType: record.mimeType,
    mode: record.mode,
    model: record.model,
    prompt: record.prompt,
    sizeBytes: record.sizeBytes,
    createdAt: record.createdAt,
    serverSaved: record.serverSaved,
    storage: 'local',
  };
}

export async function listClientHistoryItems() {
  if (!isBrowser()) return [];

  const db = await openDb();
  try {
    const records = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error || new Error('Failed to read browser history.'));
    });

    return records
      .filter((rec) => rec && rec.id && rec.blob)
      .map((rec) => {
        const objectUrl = URL.createObjectURL(rec.blob);
        return {
          id: rec.id,
          filename: `bra-${rec.mode || 'image'}-${String(rec.id).slice(0, 8)}.${rec.ext || 'png'}`,
          ext: rec.ext || 'png',
          mimeType: rec.mimeType || rec.blob.type || 'image/png',
          mode: rec.mode || '',
          model: rec.model || '',
          prompt: rec.prompt || '',
          sizeBytes: rec.sizeBytes || rec.blob.size || 0,
          createdAt: rec.createdAt || '',
          imageUrl: objectUrl,
          downloadUrl: objectUrl,
          objectUrl,
          storage: 'local',
          serverSaved: Boolean(rec.serverSaved),
        };
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } finally {
    db.close();
  }
}

export async function deleteClientHistoryItem(id) {
  if (!isBrowser() || !id) return false;

  const db = await openDb();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to delete image from browser history.'));
    });
    return true;
  } finally {
    db.close();
  }
}

export function mergeHistoryItems(serverItems, localItems) {
  const byId = new Map();

  for (const item of Array.isArray(serverItems) ? serverItems : []) {
    if (!item?.id) continue;
    byId.set(item.id, { ...item, storage: 'server', serverSaved: true });
  }

  for (const item of Array.isArray(localItems) ? localItems : []) {
    if (!item?.id) continue;
    if (byId.has(item.id)) {
      // Server version exists; release unused local blob URL
      if (item.objectUrl) {
        URL.revokeObjectURL(item.objectUrl);
      }
      const existing = byId.get(item.id);
      byId.set(item.id, { ...existing, hasLocalCopy: true });
    } else {
      byId.set(item.id, { ...item, storage: 'local', serverSaved: false });
    }
  }

  return Array.from(byId.values()).sort((a, b) =>
    (b.createdAt || '').localeCompare(a.createdAt || '')
  );
}
