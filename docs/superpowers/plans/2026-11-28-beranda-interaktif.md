# Beranda interaktif — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Gaya visual senada materi + cari/filter + peta jalan fase + mode pemilik (progres, lanjutkan).

**Architecture:** Fungsi murni di `src/lib/` (search, roadmap, progress) diuji Vitest; halaman Astro merender HTML statis lengkap; `<script>` Astro menambah perilaku (progressive enhancement). Status disimpan di localStorage hanya dalam mode pemilik.

**Tech Stack:** Astro 5, TypeScript, Vitest, node:test + node-html-parser, Playwright (`CHROME_PATH` untuk Chrome sistem).

**Spec:** `docs/superpowers/specs/2026-11-28-beranda-interaktif-design.md`

## Global Constraints
- Fonts: Figtree (400/600/800) + JetBrains Mono (400/600) via Google Fonts `<link>` di Base layout.
- localStorage keys persis: `cb:owner` (`'1'`), `cb:done` (JSON array id materi), `cb:last` (JSON `{id, judul, project, url, at}`).
- `?mode=saya` → set owner; `?mode=pembaca` → hapus owner. Mode pengunjung tidak menulis apa pun ke localStorage.
- Akses localStorage selalu dalam try/catch; data rusak = kosong.
- Tanpa JS: semua daftar & tautan tetap ada di HTML.
- `public/materi/**` tidak diubah. UI bahasa Indonesia. `npm run build` → `dist`.
- Label teks persis: "Lanjutkan belajar", "Tandai selesai", "Selesai ✓", "akan datang", "Tidak ada materi yang cocok.", filter "Semua" / "Interaktif" / "Dokumen", "Cari materi…".

## Review Focus
1. Pengunjung (tanpa `cb:owner`) tidak melihat checkbox/bar/tombol selesai/kartu lanjutkan dan localStorage tetap kosong setelah membuka halaman materi → e2e Task 3.
2. `cb:done` berisi JSON rusak → halaman tetap jalan, progres 0 → unit Task 3 + e2e.
3. Kueri cari dengan huruf besar/aksen/spasi berlebih ("  LINUX ") tetap cocok → unit Task 2.
4. Fase punya materi tapi tidak ada di frontmatter → tetap muncul di timeline → unit Task 2.
5. Layar 375px: timeline & bilah atas tidak membuat scroll horizontal halaman → e2e Task 3.

---

### Task 1: Gaya visual baru + data fase DevOps
**Files:** Modify `src/styles/global.css`, `src/layouts/Base.astro`, `src/pages/index.astro`, `src/pages/[project]/index.astro`, `src/pages/[project]/[...slug].astro`, `src/pages/404.astro`, `src/content/projects/devops.md`; update `tests/build/pages.test.mjs` bila markup berubah.
- [ ] Bahasa gaya per spec §1: token warna `light-dark()` (latar, latar-2, garis, tinta, redup, aksen biru; chip hijau "Interaktif", ungu "Dokumen" via `color-mix`), `.band`/`.band.alt`, `.wrap` (1100px), `.chip`. Ganti kartu bergaris-kiri di beranda dengan kartu biasa (border 1px, radius 12px).
- [ ] Beranda: pita judul (eyebrow mono "catatan-belajar", h1, lede), pita project (grid kartu, 2 kolom ≥720px).
- [ ] Halaman project: pita judul (breadcrumb mono, h1, deskripsi); Rujukan & fase sebagai `<section id="fase-N">`; tiap materi `<li data-materi-id="<id>">` dengan chip tipe. Halaman materi: bilah atas bergaya sama (tinggi `--bar-h` tetap).
- [ ] `devops.md` `fase` 0–7 persis nama di spec §5.
- [ ] `npm run build && npm test` PASS (perbarui selector test yang berubah, jangan hapus asersi perilaku). Commit `style: gaya visual senada materi`.

### Task 2: Peta jalan fase + cari & filter
**Files:** Create `src/lib/roadmap.ts`, `src/lib/search.ts`, `src/components/Roadmap.astro`, `src/components/Search.astro`, `tests/unit/roadmap.test.ts`, `tests/unit/search.test.ts`; Modify `src/pages/index.astro`, `src/pages/[project]/index.astro`, `tests/build/pages.test.mjs`.
**Interfaces (Produces):**
- `buildRoadmap(project: ProjectEntry, materi: MateriEntry[]): { nomor: number; nama: string; label: string; jumlah: number; tersedia: boolean }[]` — gabungan fase frontmatter + fase yang punya materi, urut nomor; `label` sama dengan `buildTree` (pakai helper yang sama).
- `type SearchItem = { id: string; judul: string; deskripsi: string; project: string; projectJudul: string; tipe: 'html'|'dokumen'; url: string }`
- `normalize(s: string): string` (lowercase, hapus diakritik NFD, rapikan spasi); `filterItems(items: SearchItem[], query: string, tipe: 'semua'|'html'|'dokumen'): SearchItem[]` (semua kata kueri harus muncul di judul/deskripsi/projectJudul).
- [ ] Unit test dulu (RED): roadmap — fase frontmatter tanpa materi `tersedia:false, jumlah:0`; fase materi tak terdaftar ikut; urutan. search — `"  LINUX "` cocok "Fase 0 · Linux…"; dua kata harus keduanya; filter tipe; kueri kosong + semua = semua item.
- [ ] Implementasi lib → GREEN.
- [ ] `Roadmap.astro` di atas halaman project: `<ol class="roadmap">`, item tersedia = `<a href="#fase-N">`, lainnya `<span>` + "akan datang"; `data-fase="N"` di tiap item. Scroll horizontal di dalam elemen sendiri di layar kecil.
- [ ] `Search.astro` di beranda: `<input type="search" placeholder="Cari materi…">`, tombol filter (`aria-pressed`), indeks `<script type="application/json" id="search-index">` dari koleksi, `<ul id="search-results" hidden>`; JS memakai `filterItems` (import dari lib, dibundel Astro). Kartu project disembunyikan saat hasil tampil.
- [ ] Build test: halaman devops punya 8 item `.roadmap li`, 1 tautan `#fase-0`, 7 "akan datang"; beranda punya `#search-index` JSON valid berisi 3 item.
- [ ] `npm run build && npm test` PASS. Commit `feat: peta jalan fase, cari & filter`.

### Task 3: Mode pemilik — progres & lanjutkan + README
**Files:** Create `src/lib/progress.ts`, `src/scripts/owner.ts`, `tests/unit/progress.test.ts`; Modify pages/components (checkbox, bar, tombol, kartu lanjutkan — dirender `hidden`, diaktifkan JS), `tests/e2e/materi.spec.mjs` (atau file e2e baru), `README.md`.
**Interfaces (Produces):**
- `type Store = { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }`
- `isOwner(s: Store): boolean`; `applyModeParam(search: string, s: Store): void` (`?mode=saya` / `?mode=pembaca`)
- `getDone(s: Store): Set<string>` (JSON rusak → kosong); `setDone(s: Store, id: string, done: boolean): Set<string>`
- `progress(ids: string[], done: Set<string>): { selesai: number; total: number; persen: number }`
- `getLast(s: Store): Last | null`; `setLast(s: Store, last: Last): void`
- Semua fungsi menangkap error storage (throw → anggap kosong / no-op).
- [ ] Unit test dulu (RED) dengan Store palsu: mode param; done toggle; JSON rusak; progress 1/2 = 50; storage yang throw.
- [ ] Implementasi → GREEN. `owner.ts` dijalankan di setiap halaman: `applyModeParam(location.search, localStorage)`; bila owner → tampilkan elemen `[data-owner]`, isi checkbox dari `cb:done`, update bar (`<progress>` atau div dengan `aria-valuenow`), titik timeline fase selesai (`.done`), kartu "Lanjutkan belajar" di beranda dari `cb:last`; halaman materi html/dokumen: bila owner → `setLast`, tombol "Tandai selesai"/"Selesai ✓".
- [ ] E2E (Playwright, `CHROME_PATH`): pengunjung — tidak ada `[data-owner]` yang terlihat, `localStorage.length===0` setelah buka materi. Pemilik — buka `/?mode=saya`, buka materi Linux, klik "Tandai selesai" → beranda menampilkan "Lanjutkan belajar" + bar DevOps 1/2; `cb:done` diisi `'{rusak'` → halaman tetap tanpa pageerror. 375px: halaman project tanpa scroll horizontal.
- [ ] README: bagian "Mode pemilik" (cara aktif/nonaktif, data hanya di browser ini) dan "Peta jalan" (tambah fase di frontmatter project).
- [ ] `npm run build && npm test && CHROME_PATH=/usr/bin/google-chrome npm run test:e2e` PASS. Commit `feat: mode pemilik, progres, lanjutkan belajar`.
