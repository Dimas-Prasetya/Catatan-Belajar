import { describe, it, expect } from 'vitest';
import { buildTree, materiSlug, type MateriEntry, type ProjectEntry } from '../../src/lib/tree';

const m = (id: string, project: string, extra: Partial<MateriEntry['data']> = {}): MateriEntry => ({
  id,
  data: { judul: id, deskripsi: 'd', project, urutan: 1, tipe: 'html', file: 'x.html', ...extra },
});
const p = (id: string, fase?: { nomor: number; nama: string }[]): ProjectEntry => ({
  id,
  data: { judul: id, deskripsi: 'd', urutan: 1, fase },
});

describe('buildTree', () => {
  it('mengelompokkan per fase naik, urut urutan lalu judul', () => {
    const tree = buildTree(p('a'), [
      m('a/fase-1/z', 'a', { fase: 1, urutan: 1, judul: 'Z' }),
      m('a/fase-0/b', 'a', { fase: 0, urutan: 2, judul: 'B' }),
      m('a/fase-0/c', 'a', { fase: 0, urutan: 1, judul: 'C' }),
      m('a/fase-0/a', 'a', { fase: 0, urutan: 1, judul: 'A' }),
    ]);
    expect(tree.fase.map((f) => f.nomor)).toEqual([0, 1]);
    expect(tree.fase[0].materi.map((x) => x.data.judul)).toEqual(['A', 'C', 'B']);
  });

  it('nama fase dari project, fallback "Fase N"', () => {
    const tree = buildTree(p('a', [{ nomor: 1, nama: 'Dasar' }]), [
      m('a/fase-1/x', 'a', { fase: 1 }),
      m('a/fase-2/y', 'a', { fase: 2 }),
    ]);
    expect(tree.fase.map((f) => f.nama)).toEqual(['Dasar', 'Fase 2']);
    expect(tree.fase.map((f) => f.label)).toEqual(['Fase 1: Dasar', 'Fase 2']);
  });

  it('dokumen tanpa fase masuk rujukan', () => {
    const tree = buildTree(p('a'), [m('a/doc', 'a', { tipe: 'dokumen', file: undefined })]);
    expect(tree.rujukan).toHaveLength(1);
    expect(tree.fase).toEqual([]);
  });

  it('mengabaikan materi project lain; kosong -> struktur kosong', () => {
    const tree = buildTree(p('a'), [m('b/fase-0/x', 'b', { fase: 0 })]);
    expect(tree).toEqual({ rujukan: [], fase: [] });
  });
});

describe('buildTree dengan reference object', () => {
  it('menerima data.project berbentuk { collection, id }', () => {
    const ref = m('a/fase-0/x', 'a', { fase: 0 });
    (ref.data as { project: unknown }).project = { collection: 'projects', id: 'a' };
    const other = m('b/fase-0/y', 'b', { fase: 0 });
    (other.data as { project: unknown }).project = { collection: 'projects', id: 'b' };
    const tree = buildTree(p('a'), [ref, other]);
    expect(tree.fase).toHaveLength(1);
    expect(tree.fase[0].materi[0].id).toBe('a/fase-0/x');
  });
});

describe('nama file sama di dua project', () => {
  it('tetap terpisah per project dengan id dan slug berbeda', () => {
    const a = m('a/fase-0/lampu', 'a', { fase: 0 });
    const b = m('b/fase-0/lampu', 'b', { fase: 0 });
    const all = [a, b];
    expect(buildTree(p('a'), all).fase[0].materi).toEqual([a]);
    expect(buildTree(p('b'), all).fase[0].materi).toEqual([b]);
    expect(materiSlug(a)).toBe(materiSlug(b));
    expect(a.id).not.toBe(b.id);
  });
});

describe('materiSlug', () => {
  it('membuang prefix project', () => {
    expect(materiSlug({ id: 'devops/fase-0/linux' } as MateriEntry)).toBe('fase-0/linux');
  });
});
