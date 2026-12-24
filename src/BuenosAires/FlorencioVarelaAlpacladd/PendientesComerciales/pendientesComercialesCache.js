const CACHE_KEY = "fv_pendientes_comerciales_cache_v3";

/** @type {{ items: any[], updatedAt: number } | null} */
let memoryCache = null;

const cacheUtilizable = (items) =>
  Array.isArray(items) &&
  items.length > 0 &&
  items.some((row) => row?.STOCK != null && Object.prototype.hasOwnProperty.call(row, "SECTOR"));

/**
 * @returns {{ items: any[], updatedAt: number } | null}
 */
export function loadCache() {
  if (cacheUtilizable(memoryCache?.items)) return memoryCache;
  try {
    const raw = sessionStorage.getItem(CACHE_KEY) || localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !cacheUtilizable(parsed.items)) return null;
    memoryCache = {
      items: parsed.items,
      updatedAt: parsed.updatedAt || 0,
    };
    return memoryCache;
  } catch {
    return null;
  }
}

/**
 * @param {{ items: any[], updatedAt?: number }} payload
 */
export function saveCache({ items, updatedAt = Date.now() }) {
  if (!cacheUtilizable(items)) return memoryCache;
  const next = {
    items: Array.isArray(items) ? items : [],
    updatedAt: updatedAt || Date.now(),
  };
  memoryCache = next;
  const raw = JSON.stringify(next);
  try {
    sessionStorage.setItem(CACHE_KEY, raw);
  } catch {
    /* ignore quota / private mode */
  }
  try {
    localStorage.setItem(CACHE_KEY, raw);
  } catch {
    /* ignore quota / private mode */
  }
  return next;
}
