export const FAVORITES_KEY = 'storefront:favorites:v1';
export const COMPARE_KEY = 'storefront:compare:v1';
export const STOREFRONT_EVENT = 'storefront:guest-state';
export const COMPARE_LIMIT = 4;

export function readSlugs(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    return Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === 'string' && item.length <= 180))] : [];
  } catch { return []; }
}

export function writeSlugs(key: string, slugs: string[]) {
  window.localStorage.setItem(key, JSON.stringify([...new Set(slugs)].slice(0, key === COMPARE_KEY ? COMPARE_LIMIT : 100)));
  window.dispatchEvent(new Event(STOREFRONT_EVENT));
}
