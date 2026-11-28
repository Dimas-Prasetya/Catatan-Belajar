export type MateriEntry = {
  id: string;
  data: {
    judul: string;
    deskripsi: string;
    project: string | { id: string };
    fase?: number;
    urutan: number;
    tipe: 'html' | 'dokumen';
    file?: string;
    chat?: string;
    tanggal?: Date;
  };
};

export type ProjectEntry = {
  id: string;
  data: {
    judul: string;
    deskripsi: string;
    urutan: number;
    fase?: { nomor: number; nama: string }[];
  };
};

export type Tree = {
  rujukan: MateriEntry[];
  fase: { nomor: number; nama: string; label: string; materi: MateriEntry[] }[];
};

const byUrutanJudul = (a: MateriEntry, b: MateriEntry) =>
  a.data.urutan - b.data.urutan || a.data.judul.localeCompare(b.data.judul, 'id');

export const projectId = (m: MateriEntry) =>
  typeof m.data.project === 'string' ? m.data.project : m.data.project.id;

/** Nama & label fase; fallback "Fase N" bila tak terdaftar di frontmatter project. */
export function faseLabel(project: ProjectEntry, nomor: number): { nama: string; label: string } {
  const named = project.data.fase?.find((f) => f.nomor === nomor)?.nama;
  return { nama: named ?? `Fase ${nomor}`, label: named ? `Fase ${nomor}: ${named}` : `Fase ${nomor}` };
}

/** Group a project's materi into rujukan (no fase) and ascending fase. */
export function buildTree(project: ProjectEntry, materi: MateriEntry[]): Tree {
  const own = materi.filter((m) => projectId(m) === project.id);
  const rujukan = own.filter((m) => m.data.fase === undefined).sort(byUrutanJudul);
  const groups = new Map<number, MateriEntry[]>();
  for (const m of own) {
    if (m.data.fase === undefined) continue;
    const list = groups.get(m.data.fase) ?? [];
    list.push(m);
    groups.set(m.data.fase, list);
  }
  const fase = [...groups.entries()]
    .sort(([a], [b]) => a - b)
    .map(([nomor, items]) => {
      return {
        nomor,
        ...faseLabel(project, nomor),
        materi: items.sort(byUrutanJudul),
      };
    });
  return { rujukan, fase };
}

/** Entry id without the leading `<project>/` segment. */
export function materiSlug(entry: MateriEntry): string {
  return entry.id.split('/').slice(1).join('/');
}
