import { describe, it, expect } from 'vitest';
import { filterItems, normalize, type SearchItem } from '../../src/lib/search';

const it1: SearchItem = { id: 'devops/f0', judul: 'Fase 0 · Linux, Jaringan, Git', deskripsi: 'Fondasi', project: 'devops', projectJudul: 'DevOps', tipe: 'html', url: '/devops/f0/' };
const it2: SearchItem = { id: 'devops/sil', judul: 'Silabus', deskripsi: 'Peta Kubernetes', project: 'devops', projectJudul: 'DevOps', tipe: 'dokumen', url: '/devops/sil/' };
const it3: SearchItem = { id: 'e/ohm', judul: 'Hukum Ohm', deskripsi: 'Tegangan & arus', project: 'elektronika', projectJudul: 'Elektronika', tipe: 'html', url: '/e/ohm/' };
const all = [it1, it2, it3];

describe('normalize', () => {
  it('lowercase, tanpa aksen, spasi rapi', () => {
    expect(normalize('  CAFÉ   Ünï  ')).toBe('cafe uni');
  });
});
describe('filterItems', () => {
  it('"  LINUX " cocok judul', () => expect(filterItems(all, '  LINUX ', 'semua')).toEqual([it1]));
  it('semua kata harus muncul', () => {
    expect(filterItems(all, 'linux git', 'semua')).toEqual([it1]);
    expect(filterItems(all, 'linux ohm', 'semua')).toEqual([]);
  });
  it('cocok deskripsi dan nama project', () => {
    expect(filterItems(all, 'kubernetes', 'semua')).toEqual([it2]);
    expect(filterItems(all, 'elektronika', 'semua')).toEqual([it3]);
  });
  it('filter tipe', () => {
    expect(filterItems(all, '', 'dokumen')).toEqual([it2]);
    expect(filterItems(all, 'devops', 'html')).toEqual([it1]);
  });
  it('kueri kosong + semua = semua', () => expect(filterItems(all, '   ', 'semua')).toEqual(all));
});
