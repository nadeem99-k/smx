import { randomUUID } from 'crypto';
import fs from 'fs/promises';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const IMAGES_DIR = path.join(DATA_DIR, 'images');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

const MIME_TO_EXT = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const EXT_TO_MIME = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
};

async function ensureStorage() {
  await fs.mkdir(IMAGES_DIR, { recursive: true });
}

async function readHistoryFile() {
  try {
    const raw = await fs.readFile(HISTORY_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err?.code === 'ENOENT') return [];
    throw err;
  }
}

async function writeHistoryFile(items) {
  await ensureStorage();
  const tempFile = `${HISTORY_FILE}.${randomUUID()}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(items, null, 2), 'utf8');
  await fs.rename(tempFile, HISTORY_FILE);
}

function sanitizeId(id) {
  return String(id || '').replace(/[^a-zA-Z0-9_-]/g, '');
}

async function imageSourceToBuffer(imageSource) {
  if (typeof imageSource !== 'string' || !imageSource.trim()) {
    throw new Error('Invalid image source.');
  }

  if (imageSource.startsWith('data:')) {
    const match = imageSource.match(/^data:([^;]+);base64,(.+)$/s);
    if (!match) {
      throw new Error('Unsupported data URI format.');
    }
    const mimeType = match[1].toLowerCase();
    const buffer = Buffer.from(match[2], 'base64');
    const ext = MIME_TO_EXT[mimeType] || 'png';
    return { buffer, mimeType, ext };
  }

  const response = await fetch(imageSource, {
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch generated image (${response.status}).`);
  }

  const contentTypeHeader = response.headers.get('content-type') || 'image/png';
  const mimeType = contentTypeHeader.split(';')[0].trim().toLowerCase();
  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const ext = MIME_TO_EXT[mimeType] || 'png';
  return { buffer, mimeType, ext };
}

export function formatHistoryItem(item) {
  return {
    id: item.id,
    filename: item.filename,
    mimeType: item.mimeType || EXT_TO_MIME[item.ext] || 'image/png',
    mode: item.mode || '',
    model: item.model || '',
    prompt: item.prompt || '',
    sizeBytes: item.sizeBytes || 0,
    createdAt: item.createdAt,
    imageUrl: `/api/history/${item.id}/image`,
    downloadUrl: `/api/history/${item.id}/image?download=1`,
  };
}

export async function listHistoryItems() {
  const items = await readHistoryFile();
  return items.map(formatHistoryItem);
}

export async function fetchImageBuffer(imageSource) {
  return imageSourceToBuffer(imageSource);
}

export async function saveHistoryImage({ imageSource, mode, model, prompt }) {
  const { buffer, mimeType, ext } = await imageSourceToBuffer(imageSource);
  await ensureStorage();

  const id = randomUUID();
  const filename = `${id}.${ext}`;
  const filePath = path.join(IMAGES_DIR, filename);

  await fs.writeFile(filePath, buffer);

  const entry = {
    id,
    filename,
    ext,
    mimeType,
    mode: String(mode || ''),
    model: String(model || ''),
    prompt: String(prompt || '').trim(),
    sizeBytes: buffer.length,
    createdAt: new Date().toISOString(),
  };

  const items = await readHistoryFile();
  items.unshift(entry);
  await writeHistoryFile(items);

  return formatHistoryItem(entry);
}

export async function getHistoryImageFile(rawId) {
  const id = sanitizeId(rawId);
  if (!id) return null;

  const items = await readHistoryFile();
  const entry = items.find((item) => item.id === id);
  if (!entry) return null;

  const safeFilename = path.basename(entry.filename);
  const filePath = path.join(IMAGES_DIR, safeFilename);

  try {
    const buffer = await fs.readFile(filePath);
    return {
      entry,
      buffer,
      mimeType: entry.mimeType || EXT_TO_MIME[entry.ext] || 'image/png',
    };
  } catch (err) {
    if (err?.code === 'ENOENT') return null;
    throw err;
  }
}

export async function deleteHistoryItem(rawId) {
  const id = sanitizeId(rawId);
  if (!id) return false;

  const items = await readHistoryFile();
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) return false;

  const [removed] = items.splice(index, 1);
  await writeHistoryFile(items);

  const safeFilename = path.basename(removed.filename);
  const filePath = path.join(IMAGES_DIR, safeFilename);
  await fs.unlink(filePath).catch(() => {});

  return true;
}
