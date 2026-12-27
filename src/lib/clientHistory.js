const DB_NAME = 'bra_studio_history';
const DB_VERSION = 2;
const STORE_NAME = 'images';
const LS_KEY = 'bra_studio_history_v2';
const LS_MAX_ITEMS = 12;

const MIME_TO_EXT = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

function isBrowser() {
  return typeof window !== 'undefined';
}

function hasIndexedDb() {
  return isBrowser() && typeof indexedDB !== 'undefined';
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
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

function blobToDataUri(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:')) {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image bytes.'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to read image bytes.'));
    reader.readAsDataURL(blob);
  });
}

function estimateDataUriBytes(dataUri) {
  if (typeof dataUri !== 'string') return 0;
  const idx = dataUri.indexOf(',');
  if (idx === -1) return dataUri.length;
  return Math.floor(((dataUri.length - idx - 1) * 3) / 4);
}

/**
 * Compresses large images to a crisp JPEG data URI (max 1440px, quality 0.88)
 * so saving works reliably across Desktop, Android, iOS Safari, and Incognito.
 */
function compressDataUriIfNeeded(dataUri, maxBytes = 650 * 1024) {
  return new Promise((resolve) => {
    if (!isBrowser() || estimateDataUriBytes(dataUri) <= maxBytes) {
      resolve(dataUri);
      return;
    }

    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 1440;
        let { naturalWidth: w, naturalHeight: h } = img;
        if (!w || !h) {
          resolve(dataUri);
          return;
        }
        if (w > maxSide || h > maxSide) {
          const scale = maxSide / Math.max(w, h);
          w = Math.round(w * scale);
          h = Math.round(h * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUri);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/jpeg', 0.88);
        resolve(compressed && compressed.startsWith('data:') ? compressed : dataUri);
      } catch {
        resolve(dataUri);
      }
    };
    img.onerror = () => resolve(dataUri);
    img.src = dataUri;
  });
}

function readLocalStorageItems() {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalStorageItems(items) {
  if (!isBrowser()) return;
  try {
    const trimmed = items.slice(0, LS_MAX_ITEMS);
    window.localStorage.setItem(LS_KEY, JSON.stringify(trimmed));
  } catch {
    // If quota exceeded, keep progressively fewer items
    try {
      for (let count = Math.min(items.length, 6); count >= 1; count -= 1) {
        try {
          window.localStorage.setItem(LS_KEY, JSON.stringify(items.slice(0, count)));
          return;
        } catch {
          // try fewer
        }
      }
    } catch {
      // ignore
    }
  }
}

async function fetchAsDataUri(source) {
  if (typeof source !== 'string' || !source.trim()) {
    throw new Error('Empty image source.');
  }

  if (source.startsWith('data:')) {
    return source;
  }

  const response = await fetch(source, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Failed to fetch image (${response.status}).`);
  }
  const blob = await response.blob();
  if (!blob || blob.size === 0) {
    throw new Error('Fetched image is empty.');
  }
  if (blob.type && !blob.type.startsWith('image/') && blob.type !== 'application/octet-stream') {
    throw new Error(`Invalid image type: ${blob.type}`);
  }
  return blobToDataUri(blob);
}

async function resolveFirstDataUri(sources) {
  const unique = sources.filter(
    (src, idx, arr) => typeof src === 'string' && src.trim() && arr.indexOf(src) === idx
  );
  if (unique.length === 0) {
    throw new Error('No valid image source provided.');
  }

  let lastErr = null;
  for (const src of unique) {
    try {
      return await fetchAsDataUri(src);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Could not read generated image.');
}

function getMimeFromDataUri(dataUri) {
  const match = /^data:([^;]+);/i.exec(dataUri || '');
  return match ? match[1].toLowerCase() : 'image/jpeg';
}

export async function saveClientHistoryItem({
  id,
  imageSource,
  fallbackImageSource,
  extraSources = [],
  mode,
  model,
  prompt,
  createdAt,
  serverSaved = false,
}) {
  if (!isBrowser()) return null;

  const rawDataUri = await resolveFirstDataUri([
    imageSource,
    fallbackImageSource,
    ...(Array.isArray(extraSources) ? extraSources : []),
  ]);

  const dataUri = await compressDataUriIfNeeded(rawDataUri);
  const mimeType = getMimeFromDataUri(dataUri);
  const ext = MIME_TO_EXT[mimeType] || 'jpg';
  const itemId = id || generateId();
  const sizeBytes = estimateDataUriBytes(dataUri);

  const record = {
    id: itemId,
    dataUri,
    ext,
    mimeType,
    mode: String(mode || ''),
    model: String(model || ''),
    prompt: String(prompt || '').trim(),
    sizeBytes,
    createdAt: createdAt || new Date().toISOString(),
    serverSaved: Boolean(serverSaved),
    storage: 'local',
  };

  let savedToIdb = false;
  if (hasIndexedDb()) {
    try {
      const db = await openDb();
      try {
        await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          store.put(record);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error || new Error('IndexedDB write failed.'));
          tx.onabort = () => reject(tx.error || new Error('IndexedDB write aborted.'));
        });
        savedToIdb = true;
      } finally {
        db.close();
      }
    } catch (err) {
      console.warn('IndexedDB save failed, using localStorage fallback:', err?.message || err);
    }
  }

  // Always mirror a compact copy to localStorage as backup for iOS/Safari/WebView
  const lsItems = readLocalStorageItems().filter((item) => item?.id !== itemId);
  lsItems.unshift(record);
  writeLocalStorageItems(lsItems);

  if (!savedToIdb && readLocalStorageItems().every((item) => item?.id !== itemId)) {
    throw new Error('Browser blocked local history storage.');
  }

  return {
    id: record.id,
    filename: `bra-${record.mode || 'image'}-${String(record.id).slice(0, 8)}.${record.ext}`,
    ext: record.ext,
    mimeType: record.mimeType,
    mode: record.mode,
    model: record.model,
    prompt: record.prompt,
    sizeBytes: record.sizeBytes,
    createdAt: record.createdAt,
    imageUrl: record.dataUri,
    downloadUrl: record.dataUri,
    serverSaved: record.serverSaved,
    storage: 'local',
  };
}

/**
 * Bulletproof helper used by Studio, Outfits, and Mask/Emoji pages.
 * Tries data URI -> same-origin proxy -> server URL -> raw URL
 * so history saving works reliably on localhost AND serverless deploys (Vercel/Netlify).
 */
export async function saveGeneratedToHistory({
  data,
  firstImage,
  mode,
  model,
  prompt,
}) {
  const serverItem = data?.historyItem || null;
  let savedItem = serverItem;

  const proxyUrl =
    typeof firstImage === 'string' && firstImage.startsWith('http')
      ? `/api/history/proxy?url=${encodeURIComponent(firstImage)}`
      : null;

  const directDataUri =
    typeof firstImage === 'string' && firstImage.startsWith('data:')
      ? firstImage
      : data?.historyDataUri || null;

  try {
    const localSaved = await saveClientHistoryItem({
      id: serverItem?.id,
      imageSource: directDataUri || proxyUrl || serverItem?.imageUrl || firstImage,
      fallbackImageSource: proxyUrl || serverItem?.imageUrl || firstImage,
      extraSources: [serverItem?.imageUrl, proxyUrl, firstImage],
      mode,
      model: data?.model || model,
      prompt: String(prompt || '').trim(),
      createdAt: serverItem?.createdAt,
      serverSaved: Boolean(serverItem?.id),
    });

    if (localSaved) {
      savedItem = savedItem
        ? { ...savedItem, storage: 'server', hasLocalCopy: true }
        : { ...localSaved, storage: 'local' };
    }
  } catch (err) {
    console.warn('Browser history save failed:', err?.message || err);
  }

  return savedItem;
}

function formatLocalRecord(rec) {
  let imageUrl = typeof rec.dataUri === 'string' && rec.dataUri.startsWith('data:')
    ? rec.dataUri
    : '';
  let objectUrl = '';

  // Backward compatibility for older Blob-based IndexedDB records
  if (!imageUrl && rec.blob) {
    try {
      objectUrl = URL.createObjectURL(rec.blob);
      imageUrl = objectUrl;
    } catch {
      return null;
    }
  }

  if (!imageUrl) return null;

  return {
    id: rec.id,
    filename: `bra-${rec.mode || 'image'}-${String(rec.id).slice(0, 8)}.${rec.ext || 'jpg'}`,
    ext: rec.ext || 'jpg',
    mimeType: rec.mimeType || 'image/jpeg',
    mode: rec.mode || '',
    model: rec.model || '',
    prompt: rec.prompt || '',
    sizeBytes: rec.sizeBytes || estimateDataUriBytes(imageUrl),
    createdAt: rec.createdAt || '',
    imageUrl,
    downloadUrl: imageUrl,
    objectUrl,
    storage: 'local',
    serverSaved: Boolean(rec.serverSaved),
  };
}

export async function listClientHistoryItems() {
  if (!isBrowser()) return [];

  const byId = new Map();

  if (hasIndexedDb()) {
    try {
      const db = await openDb();
      try {
        const records = await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const store = tx.objectStore(STORE_NAME);
          const req = store.getAll();
          req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
          req.onerror = () => reject(req.error || new Error('Failed to read browser history.'));
        });

        for (const rec of records) {
          if (!rec?.id) continue;
          const formatted = formatLocalRecord(rec);
          if (formatted) byId.set(formatted.id, formatted);
        }
      } finally {
        db.close();
      }
    } catch (err) {
      console.warn('IndexedDB read failed, reading localStorage backup:', err?.message || err);
    }
  }

  // Merge localStorage backup items
  for (const rec of readLocalStorageItems()) {
    if (!rec?.id || byId.has(rec.id)) continue;
    const formatted = formatLocalRecord(rec);
    if (formatted) byId.set(formatted.id, formatted);
  }

  return Array.from(byId.values()).sort((a, b) =>
    (b.createdAt || '').localeCompare(a.createdAt || '')
  );
}

export async function deleteClientHistoryItem(id) {
  if (!isBrowser() || !id) return false;

  if (hasIndexedDb()) {
    try {
      const db = await openDb();
      try {
        await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          store.delete(id);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error || new Error('Failed to delete from browser history.'));
        });
      } finally {
        db.close();
      }
    } catch {
      // ignore and still delete from localStorage
    }
  }

  const remaining = readLocalStorageItems().filter((item) => item?.id !== id);
  writeLocalStorageItems(remaining);
  return true;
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
