/**
 * Platform storage adapter: WeChat mini-game -> wx storage,
 * browser preview -> localStorage, everything else -> memory.
 */
interface WxLike {
  getStorageSync?: (key: string) => unknown;
  setStorageSync?: (key: string, value: unknown) => void;
}

function wx(): WxLike | undefined {
  return (globalThis as unknown as { wx?: WxLike }).wx;
}

const memory = new Map<string, string>();

export function readItem(key: string): string | null {
  const api = wx();
  if (api && typeof api.getStorageSync === 'function') {
    try {
      const value = api.getStorageSync(key);
      if (value === undefined || value === null || value === '') return null;
      return typeof value === 'string' ? value : JSON.stringify(value);
    } catch {
      return null;
    }
  }

  try {
    const value = globalThis.localStorage?.getItem(key);
    return value ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

export function writeItem(key: string, value: string): void {
  const api = wx();
  if (api && typeof api.setStorageSync === 'function') {
    try {
      api.setStorageSync(key, value);
      return;
    } catch {
      // fall through to localStorage / memory
    }
  }

  memory.set(key, value);
  try {
    globalThis.localStorage?.setItem(key, value);
  } catch {
    // memory copy already holds it
  }
}
