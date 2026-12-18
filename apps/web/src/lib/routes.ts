export function queryString(entries: Record<string, string | number | undefined | null>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(entries)) {
    if (value !== undefined && value !== null && String(value).length) params.set(key, String(value));
  }
  return params.toString();
}
