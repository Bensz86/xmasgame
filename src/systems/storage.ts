export function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem('bkr:' + key);
    return raw === null ? fallback : JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem('bkr:' + key, JSON.stringify(value));
  } catch {
    // The game can still run when browser storage is unavailable.
  }
}
