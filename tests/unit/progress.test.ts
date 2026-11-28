import { describe, it, expect } from 'vitest';
import {
  applyModeParam, getDone, getLast, isOwner, progress, setDone, setLast, type Store,
} from '../../src/lib/progress';

function fake(init: Record<string, string> = {}): Store & { data: Record<string, string> } {
  const data = { ...init };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = v; },
    removeItem: (k) => { delete data[k]; },
  };
}
const throwing: Store = {
  getItem() { throw new Error('denied'); },
  setItem() { throw new Error('denied'); },
  removeItem() { throw new Error('denied'); },
};

describe('mode pemilik', () => {
  it('default bukan pemilik dan tidak menulis apa pun', () => {
    const s = fake();
    applyModeParam('', s);
    applyModeParam('?x=1', s);
    expect(isOwner(s)).toBe(false);
    expect(s.data).toEqual({});
  });
  it('?mode=saya mengaktifkan, ?mode=pembaca menghapus', () => {
    const s = fake();
    applyModeParam('?mode=saya', s);
    expect(s.data['cb:owner']).toBe('1');
    expect(isOwner(s)).toBe(true);
    applyModeParam('?mode=pembaca', s);
    expect(isOwner(s)).toBe(false);
    expect('cb:owner' in s.data).toBe(false);
  });
  it('nilai mode lain diabaikan', () => {
    const s = fake();
    applyModeParam('?mode=lain', s);
    expect(s.data).toEqual({});
  });
});

describe('done', () => {
  it('toggle menambah dan menghapus', () => {
    const s = fake();
    expect([...setDone(s, 'a', true)]).toEqual(['a']);
    setDone(s, 'b', true);
    expect(JSON.parse(s.data['cb:done'])).toEqual(['a', 'b']);
    expect([...setDone(s, 'a', false)]).toEqual(['b']);
    expect([...getDone(s)]).toEqual(['b']);
  });
  it('JSON rusak atau bukan array → kosong', () => {
    expect(getDone(fake({ 'cb:done': '{rusak' })).size).toBe(0);
    expect(getDone(fake({ 'cb:done': '{"a":1}' })).size).toBe(0);
    expect([...getDone(fake({ 'cb:done': '["a",3,null]' }))]).toEqual(['a']);
  });
  it('setDone di atas data rusak memulihkan', () => {
    const s = fake({ 'cb:done': '{rusak' });
    expect([...setDone(s, 'x', true)]).toEqual(['x']);
  });
});

describe('progress', () => {
  it('1 dari 2 = 50', () => {
    expect(progress(['a', 'b'], new Set(['a', 'zzz']))).toEqual({ selesai: 1, total: 2, persen: 50 });
  });
  it('kosong → 0 tanpa NaN', () => {
    expect(progress([], new Set(['a']))).toEqual({ selesai: 0, total: 0, persen: 0 });
  });
});

describe('last', () => {
  const last = { id: 'p/x', judul: 'J', project: 'P', url: '/p/x/', at: 1 };
  it('simpan dan baca', () => {
    const s = fake();
    expect(getLast(s)).toBeNull();
    setLast(s, last);
    expect(getLast(s)).toEqual(last);
  });
  it('menolak url berbahaya, menerima path internal', () => {
    const mk = (url: string) => fake({ 'cb:last': JSON.stringify({ ...last, url }) });
    for (const bad of ['javascript:alert(1)', '//evil.com', '/\\evil.com', '/a b', '/a\nb', 'https://evil.com/']) {
      expect(getLast(mk(bad))).toBeNull();
    }
    expect(getLast(mk('/devops/x/'))?.url).toBe('/devops/x/');
  });
  it('rusak atau tak lengkap → null', () => {
    expect(getLast(fake({ 'cb:last': '{rusak' }))).toBeNull();
    expect(getLast(fake({ 'cb:last': '{"id":"a"}' }))).toBeNull();
  });
});

describe('storage yang throw', () => {
  it('tidak melempar', () => {
    expect(isOwner(throwing)).toBe(false);
    expect(() => applyModeParam('?mode=saya', throwing)).not.toThrow();
    expect(getDone(throwing).size).toBe(0);
    expect([...setDone(throwing, 'a', true)]).toEqual(['a']);
    expect(getLast(throwing)).toBeNull();
    expect(() => setLast(throwing, { id: 'a', judul: 'j', project: 'p', url: '/', at: 1 })).not.toThrow();
  });
});
