import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: z.object({
    judul: z.string(),
    deskripsi: z.string(),
    urutan: z.number(),
    fase: z.array(z.object({ nomor: z.number(), nama: z.string() })).optional(),
  }),
});

const materi = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/materi' }),
  schema: z
    .object({
      judul: z.string(),
      deskripsi: z.string(),
      project: reference('projects'),
      fase: z.number().optional(),
      urutan: z.number(),
      tipe: z.enum(['html', 'dokumen']),
      file: z.string().optional(),
      chat: z.string().url().optional(),
      tanggal: z.coerce.date().optional(),
    })
    .refine((d) => d.tipe !== 'html' || !!d.file, {
      message: 'file wajib untuk tipe html',
      path: ['file'],
    })
    .refine((d) => d.tipe !== 'html' || d.fase !== undefined, {
      message: 'fase wajib untuk tipe html',
      path: ['fase'],
    }),
});

export const collections = { projects, materi };
