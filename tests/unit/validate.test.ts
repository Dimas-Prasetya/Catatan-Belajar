import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assertFilesExist } from '../../src/lib/validate';
import type { MateriEntry } from '../../src/lib/tree';

const entry = (file: string): MateriEntry => ({
  id: 'elektronika/fase-0/x',
  data: { judul: 'X', deskripsi: 'd', project: 'elektronika', fase: 0, urutan: 1, tipe: 'html', file },
});

describe('assertFilesExist', () => {
  it('throw memuat nama file yang hilang', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cb-'));
    expect(() => assertFilesExist([entry('elektronika/x.html')], dir)).toThrow(/elektronika\/x\.html/);
  });
  it('tidak throw bila file ada', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cb-'));
    mkdirSync(join(dir, 'elektronika'));
    writeFileSync(join(dir, 'elektronika/x.html'), '<p>x</p>');
    expect(() => assertFilesExist([entry('elektronika/x.html')], dir)).not.toThrow();
  });
});
