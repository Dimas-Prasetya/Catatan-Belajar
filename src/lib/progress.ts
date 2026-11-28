export type Store = {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
};
export type Last = { id: string; judul: string; project: string; url: string; at: number };

const OWNER = 'cb:owner';
const DONE = 'cb:done';
const LAST = 'cb:last';

function read(s: Store, k: string): string | null {
  try {
    return s.getItem(k);
  } catch {
    return null;
  }
}
function write(s: Store, k: string, v: string): void {
  try {
    s.setItem(k, v);
  } catch {
    /* storage tidak tersedia: abaikan */
  }
}

export function isOwner(s: Store): boolean {
  return read(s, OWNER) === '1';
}

/** `?mode=saya` mengaktifkan, `?mode=pembaca` menonaktifkan; selain itu tidak menulis apa pun. */
export function applyModeParam(search: string, s: Store): void {
  const mode = new URLSearchParams(search).get('mode');
  if (mode === 'saya') write(s, OWNER, '1');
  else if (mode === 'pembaca') {
    try {
      s.removeItem(OWNER);
    } catch {
      /* abaikan */
    }
  }
}

export function getDone(s: Store): Set<string> {
  const raw = read(s, DONE);
  if (!raw) return new Set();
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? new Set(v.filter((x): x is string => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function setDone(s: Store, id: string, done: boolean): Set<string> {
  const set = getDone(s);
  if (done) set.add(id);
  else set.delete(id);
  write(s, DONE, JSON.stringify([...set]));
  return set;
}

export function progress(ids: string[], done: Set<string>): { selesai: number; total: number; persen: number } {
  const total = ids.length;
  const selesai = ids.filter((i) => done.has(i)).length;
  return { selesai, total, persen: total === 0 ? 0 : Math.round((selesai / total) * 100) };
}

/** Hanya path internal: diawali '/', tanpa backslash/spasi/karakter kontrol, origin tetap. */
function safeUrl(url: string): boolean {
  if (!url.startsWith('/') || /[\\\s\u0000-\u001f\u007f]/.test(url)) return false;
  try {
    return new URL(url, 'https://x.invalid').origin === 'https://x.invalid';
  } catch {
    return false;
  }
}

export function getLast(s: Store): Last | null {
  const raw = read(s, LAST);
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    if (v && typeof v.id === 'string' && typeof v.judul === 'string' && typeof v.project === 'string' && typeof v.url === 'string' && safeUrl(v.url)) {
      return { id: v.id, judul: v.judul, project: v.project, url: v.url, at: Number(v.at) || 0 };
    }
  } catch {
    /* abaikan */
  }
  return null;
}

export function setLast(s: Store, last: Last): void {
  write(s, LAST, JSON.stringify(last));
}
