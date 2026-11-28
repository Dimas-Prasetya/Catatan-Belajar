import { describe, it, expect } from 'vitest';
import { buildRoadmap } from '../../src/lib/roadmap';
import type { MateriEntry, ProjectEntry } from '../../src/lib/tree';

const m = (id: string, project: string, fase?: number): MateriEntry => ({
  id,
  data: { judul: id, deskripsi: 'd', project, urutan: 1, tipe: 'html', file: 'x.html', fase },
});
const p = (fase?: { nomor: number; nama: string }[]): ProjectEntry => ({
  id: 'a',
  data: { judul: 'a', deskripsi: 'd', urutan: 1, fase },
});

describe('buildRoadmap', () => {
  it('fase frontmatter tanpa materi: tersedia false, jumlah 0', () => {
    const r = buildRoadmap(p([{ nomor: 0, nama: 'Fondasi' }, { nomor: 1, nama: 'Dasar' }]), [m('a/f0/x', 'a', 0)]);
    expect(r).toEqual([
      { nomor: 0, nama: 'Fondasi', label: 'Fase 0: Fondasi', jumlah: 1, tersedia: true },
      { nomor: 1, nama: 'Dasar', label: 'Fase 1: Dasar', jumlah: 0, tersedia: false },
    ]);
  });
  it('fase bermateri yang tak terdaftar ikut, urut nomor', () => {
    const r = buildRoadmap(p([{ nomor: 2, nama: 'B' }]), [m('a/z', 'a', 5), m('a/y', 'a', 0), m('a/w', 'a', 0)]);
    expect(r.map((x) => x.nomor)).toEqual([0, 2, 5]);
    expect(r[0]).toMatchObject({ nama: 'Fase 0', label: 'Fase 0', jumlah: 2, tersedia: true });
    expect(r[1].tersedia).toBe(false);
  });
  it('mengabaikan materi project lain dan tanpa fase', () => {
    const r = buildRoadmap(p(), [m('b/x', 'b', 0), m('a/doc', 'a')]);
    expect(r).toEqual([]);
  });
});
