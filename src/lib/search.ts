export type SearchItem = {
  id: string;
  judul: string;
  deskripsi: string;
  project: string;
  projectJudul: string;
  tipe: 'html' | 'dokumen';
  url: string;
};
export type TipeFilter = 'semua' | 'html' | 'dokumen';

export const normalize = (s: string): string =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

export function filterItems(items: SearchItem[], query: string, tipe: TipeFilter): SearchItem[] {
  const words = normalize(query).split(' ').filter(Boolean);
  return items.filter((it) => {
    if (tipe !== 'semua' && it.tipe !== tipe) return false;
    const hay = normalize(`${it.judul} ${it.deskripsi} ${it.projectJudul}`);
    return words.every((w) => hay.includes(w));
  });
}
