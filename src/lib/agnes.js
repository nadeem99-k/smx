import { buildGenerationPrompt } from './prompts.js';

export const ALLOWED_MODELS = [
  'agnes-image-2.5-flash',
  'agnes-image-2.1-flash',
  'agnes-image-2.0-flash',
];

export const DEFAULT_MODEL = 'agnes-image-2.5-flash';

const FAILURE_THRESHOLD = 5;
const PERMANENT_FAIL_CODE = 99;
const TRANSIENT_RECOVERY_MS = 90000; // Auto-recover keys after 90s of transient errors
const MAX_ATTEMPTS_PER_KEY = 3;
const REQUEST_TIMEOUT_MS = 45000;
const TOTAL_AGNES_BUDGET_MS = 120000;
const MAX_RETRIES = 60;
const MAX_QUEUE_FULL_RETRIES = 6;
const MAX_TIMEOUTS = 4;
const MAX_COOLDOWN_SLEEP_MS = 20000;

const SAFETY_KEYWORDS = [
  'safety',
  'moderation',
  'policy',
  'prohibited',
  'inappropriate',
  'nsfw',
  'sensitive',
  'violat',
];

const QUOTA_KEYWORDS = ['insufficient', 'quota', 'balance', 'credit'];

const QUEUE_FULL_KEYWORDS = [
  'queue is full',
  'queue full',
  'overloaded',
  'too busy',
  'please retry later',
];

function getBaseUrl() {
  const raw = process.env.AGNES_BASE_URL || 'https://apihub.agnes-ai.com/v1';
  return raw.replace(/\/+$/, '');
}

function loadApiKeys() {
  const raw = process.env.AGNES_API_KEYS || '';
  const parts = raw
    .split(/[\n,]+/)
    .map((k) => k.trim())
    .filter(Boolean);
  return [...new Set(parts)];
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));
}

function randomBetween(min, max) {
  return Math.floor(min + Math.random() * (max - min + 1));
}

function detectMimeType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return 'image/jpeg';

  // PNG: 89 50 4E 47
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }

  // GIF: 47 49 46 38
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return 'image/gif';
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return 'image/webp';
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  return 'image/jpeg';
}

function createPoolManager() {
  /** @type {Map<string, { backoffLevel: number, cooldownUntil: number, failCount: number, inFlight: number, lastDispatchedAt: number }>} */
  const states = new Map();

  function getOrCreateState(key) {
    let state = states.get(key);
    if (!state) {
      state = {
        backoffLevel: 0,
        cooldownUntil: 0,
        failCount: 0,
        inFlight: 0,
        lastDispatchedAt: 0,
      };
      states.set(key, state);
    }
    return state;
  }

  function syncKeys() {
    const keys = loadApiKeys();
    for (const key of keys) {
      getOrCreateState(key);
    }
    return keys;
  }

  function selectBestKey(keys, attemptCounts) {
    const now = Date.now();

    // Auto-recover keys that only hit transient errors once their recovery window passes
    for (const key of keys) {
      const s = getOrCreateState(key);
      if (
        s.failCount >= FAILURE_THRESHOLD &&
        s.failCount < PERMANENT_FAIL_CODE &&
        s.cooldownUntil > 0 &&
        s.cooldownUntil <= now
      ) {
        s.failCount = 0;
        s.backoffLevel = Math.max(0, s.backoffLevel - 1);
      }
    }

    const available = keys.filter((key) => {
      const s = getOrCreateState(key);
      const attempts = attemptCounts.get(key) || 0;
      const isPermanentlyFailed = s.failCount >= PERMANENT_FAIL_CODE;
      const isTemporarilyPaused =
        s.failCount >= FAILURE_THRESHOLD && s.cooldownUntil > now;
      return !isPermanentlyFailed && !isTemporarilyPaused && attempts < MAX_ATTEMPTS_PER_KEY;
    });

    if (available.length === 0) {
      // Check if any temporarily paused key will recover soon
      let soonestRecovery = Infinity;
      for (const key of keys) {
        const s = getOrCreateState(key);
        const attempts = attemptCounts.get(key) || 0;
        if (
          s.failCount < PERMANENT_FAIL_CODE &&
          s.failCount >= FAILURE_THRESHOLD &&
          attempts < MAX_ATTEMPTS_PER_KEY &&
          s.cooldownUntil > now &&
          s.cooldownUntil < soonestRecovery
        ) {
          soonestRecovery = s.cooldownUntil;
        }
      }
      if (Number.isFinite(soonestRecovery)) {
        return { key: null, waitUntil: soonestRecovery, exhausted: false };
      }
      return { key: null, waitUntil: null, exhausted: true };
    }

    const active = [];
    const cooling = [];

    for (const key of available) {
      const s = getOrCreateState(key);
      if (s.cooldownUntil <= now) {
        active.push(key);
      } else {
        cooling.push(key);
      }
    }

    if (active.length > 0) {
      active.sort((a, b) => {
        const aAttempts = attemptCounts.get(a) || 0;
        const bAttempts = attemptCounts.get(b) || 0;

        // 1. Untried in this request first
        const aUntried = aAttempts === 0 ? 0 : 1;
        const bUntried = bAttempts === 0 ? 0 : 1;
        if (aUntried !== bUntried) return aUntried - bUntried;

        const sa = getOrCreateState(a);
        const sb = getOrCreateState(b);

        // 2. Fewest concurrent inFlight requests
        if (sa.inFlight !== sb.inFlight) return sa.inFlight - sb.inFlight;

        // 3. Oldest lastDispatchedAt (true LRU round-robin)
        return sa.lastDispatchedAt - sb.lastDispatchedAt;
      });

      const chosen = active[0];
      const state = getOrCreateState(chosen);
      state.inFlight += 1;
      state.lastDispatchedAt = now;
      attemptCounts.set(chosen, (attemptCounts.get(chosen) || 0) + 1);
      return { key: chosen, waitUntil: null, exhausted: false };
    }

    // No active keys, find soonest cooling key
    let soonest = Infinity;
    for (const key of cooling) {
      const s = getOrCreateState(key);
      if (s.cooldownUntil < soonest) {
        soonest = s.cooldownUntil;
      }
    }

    return {
      key: null,
      waitUntil: Number.isFinite(soonest) ? soonest : null,
      exhausted: false,
    };
  }

  function releaseKey(key) {
    const s = states.get(key);
    if (s && s.inFlight > 0) {
      s.inFlight -= 1;
    }
  }

  function markSuccess(key) {
    const s = getOrCreateState(key);
    s.backoffLevel = 0;
    s.failCount = 0;
    s.cooldownUntil = 0;
  }

  function markPermanentFailure(key) {
    const s = getOrCreateState(key);
    s.failCount = PERMANENT_FAIL_CODE;
    s.cooldownUntil = 0;
  }

  function markTransientFailure(key, cooldownSeconds = 15) {
    const s = getOrCreateState(key);
    if (s.failCount >= PERMANENT_FAIL_CODE) return;
    s.failCount = Math.min(FAILURE_THRESHOLD, s.failCount + 1);
    const delayMs =
      s.failCount >= FAILURE_THRESHOLD ? TRANSIENT_RECOVERY_MS : cooldownSeconds * 1000;
    s.cooldownUntil = Math.max(s.cooldownUntil, Date.now() + delayMs);
  }

  function markRateLimited(key, retryAfterHeader) {
    const s = getOrCreateState(key);
    s.backoffLevel += 1;

    let delayMs = 10000;
    if (s.backoffLevel === 2) delayMs = 20000;
    else if (s.backoffLevel >= 3) delayMs = 40000;

    if (retryAfterHeader != null && retryAfterHeader !== '') {
      const numeric = Number(retryAfterHeader);
      if (Number.isFinite(numeric) && numeric >= 0) {
        delayMs = Math.min(numeric * 1000, 60000);
      } else {
        const parsedDate = Date.parse(retryAfterHeader);
        if (Number.isFinite(parsedDate)) {
          delayMs = Math.min(Math.max(0, parsedDate - Date.now()), 60000);
        }
      }
    }

    s.cooldownUntil = Math.max(s.cooldownUntil, Date.now() + delayMs);
  }

  function markQueueFullSpacing(key, spacingMs = 2000) {
    const s = getOrCreateState(key);
    s.cooldownUntil = Math.max(s.cooldownUntil, Date.now() + spacingMs);
  }

  function getStatus() {
    const keys = syncKeys();
    const now = Date.now();
    let activeKeys = 0;
    let coolingKeys = 0;
    let failedKeys = 0;

    for (const key of keys) {
      const s = getOrCreateState(key);
      if (s.failCount >= PERMANENT_FAIL_CODE) {
        failedKeys += 1;
      } else if (s.failCount >= FAILURE_THRESHOLD || s.cooldownUntil > now) {
        coolingKeys += 1;
      } else {
        activeKeys += 1;
      }
    }

    return {
      totalKeysConfigured: keys.length,
      activeKeys,
      coolingKeys,
      failedKeys,
    };
  }

  return {
    syncKeys,
    selectBestKey,
    releaseKey,
    markSuccess,
    markPermanentFailure,
    markTransientFailure,
    markRateLimited,
    markQueueFullSpacing,
    getStatus,
  };
}

// Keep singleton across hot reloads in dev mode
const globalForAgnes = globalThis;
const poolManager = globalForAgnes.__agnesPoolManager || createPoolManager();
if (!globalForAgnes.__agnesPoolManager) {
  globalForAgnes.__agnesPoolManager = poolManager;
}

export function getPoolStatus() {
  return poolManager.getStatus();
}

function getOrderedModels(preferredModel) {
  const start = ALLOWED_MODELS.includes(preferredModel) ? preferredModel : DEFAULT_MODEL;
  const idx = ALLOWED_MODELS.indexOf(start);
  return [...ALLOWED_MODELS.slice(idx), ...ALLOWED_MODELS.slice(0, idx)];
}

function extractErrorMessage(bodyText, status) {
  if (!bodyText) return `HTTP ${status}`;
  try {
    const json = JSON.parse(bodyText);
    const msg =
      json?.error?.message ||
      json?.message ||
      json?.error ||
      json?.detail ||
      bodyText;
    return typeof msg === 'string' ? msg.slice(0, 300) : JSON.stringify(msg).slice(0, 300);
  } catch {
    return bodyText.slice(0, 300);
  }
}

async function callAgnesOnce({ key, model, prompt, imageDataUri, timeoutMs }) {
  const url = `${getBaseUrl()}/images/generations`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        prompt,
        n: 1,
        image: imageDataUri,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (response.ok) {
      const data = await response.json();
      const items = Array.isArray(data?.data) ? data.data : [];
      const urls = items
        .map((item) => {
          if (item?.url) return item.url;
          if (item?.b64_json) return `data:image/png;base64,${item.b64_json}`;
          return null;
        })
        .filter(Boolean);

      if (urls.length === 0) {
        return {
          ok: false,
          action: 'next_key',
          error: new Error('Agnes AI returned no image data.'),
        };
      }

      poolManager.markSuccess(key);
      return { ok: true, urls };
    }

    const bodyText = await response.text().catch(() => '');
    const lowerBody = bodyText.toLowerCase();
    const status = response.status;
    const message = extractErrorMessage(bodyText, status);

    // 429: Rate limit
    if (status === 429) {
      const dailyRemaining = response.headers.get('x-ratelimit-daily-remaining');
      if (dailyRemaining === '0') {
        poolManager.markPermanentFailure(key);
      } else {
        const retryAfter = response.headers.get('retry-after');
        poolManager.markRateLimited(key, retryAfter);
      }
      await sleep(randomBetween(120, 350));
      return {
        ok: false,
        action: 'rate_limited',
        error: new Error(`Rate limited (429): ${message}`),
      };
    }

    // 401 / 403: Invalid or suspended key
    if (status === 401 || status === 403) {
      poolManager.markPermanentFailure(key);
      return {
        ok: false,
        action: 'next_key',
        error: new Error(`Authentication failed (${status}): ${message}`),
      };
    }

    // 402 or quota exhaustion body
    if (status === 402 || QUOTA_KEYWORDS.some((kw) => lowerBody.includes(kw))) {
      poolManager.markPermanentFailure(key);
      return {
        ok: false,
        action: 'next_key',
        error: new Error(`Quota/credit exhausted (${status}): ${message}`),
      };
    }

    // 400 / 422: Safety vs validation/model issue
    if (status === 400 || status === 422) {
      if (SAFETY_KEYWORDS.some((kw) => lowerBody.includes(kw))) {
        const err = new Error(`Prompt rejected by safety policy: ${message}`);
        err.code = 'AGNES_SAFETY';
        return { ok: false, action: 'abort_prompt', error: err };
      }
      return {
        ok: false,
        action: 'next_model',
        error: new Error(`Request rejected (${status}): ${message}`),
      };
    }

    // 502 / 503 / 504 or queue full / overloaded
    if (
      status === 502 ||
      status === 503 ||
      status === 504 ||
      QUEUE_FULL_KEYWORDS.some((kw) => lowerBody.includes(kw))
    ) {
      poolManager.markQueueFullSpacing(key, 2000);
      return {
        ok: false,
        action: 'queue_full',
        error: new Error(`Service busy (${status}): ${message}`),
      };
    }

    // Other 5xx or unexpected status
    poolManager.markTransientFailure(key, 15);
    return {
      ok: false,
      action: 'next_key',
      error: new Error(`Upstream error (${status}): ${message}`),
    };
  } catch (err) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
      poolManager.markTransientFailure(key, 10);
      return {
        ok: false,
        action: 'timeout',
        error: new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s.`),
      };
    }

    poolManager.markTransientFailure(key, 15);
    return {
      ok: false,
      action: 'next_key',
      error: new Error(err?.message || 'Network error calling Agnes AI.'),
    };
  }
}

export async function generateImage(userPrompt, imageBuffer, mode, preferredModel, options = {}) {
  const keys = poolManager.syncKeys();
  if (keys.length === 0) {
    const err = new Error('No Agnes AI API keys configured. Set AGNES_API_KEYS in .env.local.');
    err.status = 500;
    err.retryable = false;
    throw err;
  }

  const budgetMs = options.budgetMs ?? TOTAL_AGNES_BUDGET_MS;
  const requestTimeoutMs = options.requestTimeoutMs ?? REQUEST_TIMEOUT_MS;
  const maxRetries = options.maxRetries ?? MAX_RETRIES;
  const maxQueueFullRetries = options.maxQueueFullRetries ?? MAX_QUEUE_FULL_RETRIES;
  const maxTimeouts = options.maxTimeouts ?? MAX_TIMEOUTS;

  const deadlineMs = Date.now() + budgetMs;
  const finalPrompt = buildGenerationPrompt(userPrompt, mode);
  const mimeType = detectMimeType(imageBuffer);
  const imageDataUri = `data:${mimeType};base64,${imageBuffer.toString('base64')}`;

  const models = getOrderedModels(preferredModel);
  const attemptCounts = new Map();

  let modelOffset = 0;
  let consecutiveQueueFull = 0;
  let consecutiveTimeouts = 0;
  let consecutiveRateLimits = 0;
  let lastError = new Error('Unable to generate image.');

  for (let attempt = 0; attempt < maxRetries; attempt += 1) {
    const remainingMs = deadlineMs - Date.now();
    if (remainingMs <= 500) {
      lastError = new Error('Request budget exceeded while retrying Agnes AI.');
      lastError.retryable = true;
      break;
    }

    const selection = poolManager.selectBestKey(keys, attemptCounts);
    if (selection.exhausted) {
      lastError = new Error('All configured API keys are temporarily unavailable or exhausted.');
      lastError.status = 429;
      lastError.retryable = true;
      break;
    }

    if (!selection.key && selection.waitUntil) {
      const waitMs = Math.min(selection.waitUntil - Date.now(), MAX_COOLDOWN_SLEEP_MS);
      if (waitMs <= 0 || Date.now() + waitMs >= deadlineMs) {
        lastError = new Error('All API keys are cooling down; request budget reached.');
        lastError.status = 429;
        lastError.retryable = true;
        break;
      }
      await sleep(waitMs);
      continue;
    }

    const key = selection.key;
    const model = models[modelOffset % models.length];
    const perAttemptTimeout = Math.max(1000, Math.min(requestTimeoutMs, deadlineMs - Date.now()));

    let result;
    try {
      result = await callAgnesOnce({
        key,
        model,
        prompt: finalPrompt,
        imageDataUri,
        timeoutMs: perAttemptTimeout,
      });
    } finally {
      poolManager.releaseKey(key);
    }

    if (result.ok) {
      return { urls: result.urls, model };
    }

    lastError = result.error;

    if (result.action === 'abort_prompt') {
      lastError.status = 400;
      lastError.retryable = false;
      throw lastError;
    }

    if (result.action === 'next_model') {
      modelOffset += 1;
      consecutiveQueueFull = 0;
      consecutiveTimeouts = 0;
      if (modelOffset >= models.length) {
        lastError.status = 400;
        lastError.retryable = false;
        throw lastError;
      }
      continue;
    }

    if (result.action === 'queue_full') {
      consecutiveQueueFull += 1;
      modelOffset += 1;
      if (consecutiveQueueFull >= maxQueueFullRetries) {
        lastError.status = 503;
        lastError.retryable = true;
        throw lastError;
      }
      const backoff =
        Math.min(2000 * Math.pow(1.6, consecutiveQueueFull - 1), 6000) + randomBetween(0, 800);
      if (Date.now() + backoff >= deadlineMs) {
        lastError.status = 503;
        lastError.retryable = true;
        throw lastError;
      }
      await sleep(backoff);
      continue;
    }

    if (result.action === 'timeout') {
      consecutiveTimeouts += 1;
      consecutiveRateLimits = 0;
      // Rotate to a faster fallback model on timeout instead of retrying the same slow model
      modelOffset += 1;
      if (consecutiveTimeouts >= maxTimeouts) {
        lastError.status = 504;
        lastError.retryable = true;
        throw lastError;
      }
      continue;
    }

    if (result.action === 'rate_limited') {
      consecutiveRateLimits += 1;
      consecutiveQueueFull = 0;
      consecutiveTimeouts = 0;
      // After 2 consecutive 429s, rotate model to spread load across 2.5 -> 2.1 -> 2.0
      if (consecutiveRateLimits % 2 === 0) {
        modelOffset += 1;
      }
      continue;
    }

    // action === 'next_key'
    consecutiveQueueFull = 0;
    consecutiveTimeouts = 0;
    consecutiveRateLimits = 0;
  }

  if (lastError.retryable === undefined) {
    lastError.retryable = true;
  }
  if (!lastError.status) {
    lastError.status = 500;
  }
  throw lastError;
}
