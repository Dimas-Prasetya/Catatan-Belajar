import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { MateriEntry } from './tree';

/** Throw if any html materi references a file missing from publicDir. */
export function assertFilesExist(materi: MateriEntry[], publicDir: string): void {
  const missing = materi
    .filter((m) => m.data.tipe === 'html' && m.data.file)
    .filter((m) => !existsSync(join(publicDir, m.data.file as string)))
    .map((m) => `${m.id}: ${m.data.file}`);
  if (missing.length > 0) {
    throw new Error(`File materi tidak ditemukan di ${publicDir}:\n${missing.join('\n')}`);
  }
}
