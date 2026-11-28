import { faseLabel, projectId, type MateriEntry, type ProjectEntry } from './tree';

export type RoadmapFase = { nomor: number; nama: string; label: string; jumlah: number; tersedia: boolean };

/** Gabungan fase frontmatter + fase yang punya materi, urut nomor. */
export function buildRoadmap(project: ProjectEntry, materi: MateriEntry[]): RoadmapFase[] {
  const counts = new Map<number, number>();
  for (const m of materi) {
    if (projectId(m) !== project.id || m.data.fase === undefined) continue;
    counts.set(m.data.fase, (counts.get(m.data.fase) ?? 0) + 1);
  }
  const nomors = new Set<number>([...(project.data.fase ?? []).map((f) => f.nomor), ...counts.keys()]);
  return [...nomors]
    .sort((a, b) => a - b)
    .map((nomor) => {
      const jumlah = counts.get(nomor) ?? 0;
      return { nomor, ...faseLabel(project, nomor), jumlah, tersedia: jumlah > 0 };
    });
}
