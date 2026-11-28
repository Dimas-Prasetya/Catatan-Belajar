# Catatan Belajar — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Situs statis Astro publik yang menampilkan hasil belajar (artifact HTML & dokumen) dalam struktur Induk → Project → Fase → Materi, siap deploy ke Cloudflare Pages.

**Architecture:** Astro Content Collections (`projects`, `materi`) menyimpan metadata; file HTML artifact disajikan apa adanya dari `public/materi/` dan ditampilkan lewat `<iframe>`. Fungsi murni `buildTree()` mengubah koleksi menjadi pohon fase/materi untuk halaman project. Validasi (skema Zod + cek file HTML ada) membuat build gagal dengan pesan jelas.

**Tech Stack:** Astro 5 (output static), TypeScript, Zod (bawaan `astro:content`), Vitest (unit), `node:test` + `node-html-parser` (cek hasil build), Playwright (cek materi di browser, Task 4).

**Spec:** `docs/superpowers/specs/2026-11-28-belajar-hub-design.md`

## Global Constraints

- Output statis; Cloudflare Pages: build `npm run build`, output `dist`.
- Bahasa antarmuka: Indonesia. Nama situs: "Catatan Belajar".
- File HTML artifact di `public/materi/**` **tidak boleh diubah** isinya (byte-identik dengan sumber).
- Frontmatter materi: `judul`, `deskripsi`, `project`, `fase` (angka, opsional untuk `tipe: dokumen`), `urutan`, `tipe` (`html` | `dokumen`), `file` (wajib bila `html`), `chat` (URL, opsional), `tanggal` (opsional).
- Project frontmatter: `judul`, `deskripsi`, `urutan`, `fase?: {nomor, nama}[]`; tanpa nama → "Fase N".
- Dukung terang/gelap mengikuti sistem; nyaman di layar HP.
- Situs publik, tanpa login.

## Review Focus

1. `tipe: html` yang `file`-nya tidak ada di `public/materi/` → build harus gagal dengan pesan menyebut path (bukan iframe 404 diam-diam). Test di Task 1.
2. Materi `dokumen` tanpa `fase` → tampil di bagian "Rujukan", bukan crash/"Fase undefined". Test di Task 1.
3. Dua project punya materi dengan nama file sama (mis. `fase-0/pengantar`) → URL tidak bentrok karena di-scope per project. Test di Task 2.
4. Project tanpa materi → halaman project tetap ter-build dengan pesan "Belum ada materi". Test di Task 1 & 2.
5. Urutan: fase naik, materi dalam fase naik berdasarkan `urutan`, seri diurutkan berdasarkan judul. Test di Task 1.

---

### Task 1: Scaffold, skema konten, dan `buildTree`

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `.gitignore`, `src/content.config.ts`, `src/lib/tree.ts`, `src/lib/validate.ts`, `tests/unit/tree.test.ts`, `tests/unit/validate.test.ts`

**Interfaces:**
- Produces:
  - `type MateriEntry = { id: string; data: { judul; deskripsi; project: string; fase?: number; urutan: number; tipe: 'html'|'dokumen'; file?: string; chat?: string; tanggal?: Date } }`
  - `type ProjectEntry = { id: string; data: { judul; deskripsi; urutan: number; fase?: {nomor:number; nama:string}[] } }`
  - `buildTree(project: ProjectEntry, materi: MateriEntry[]): { rujukan: MateriEntry[]; fase: { nomor: number; nama: string; materi: MateriEntry[] }[] }` — hanya materi milik `project.id`.
  - `materiSlug(entry: MateriEntry): string` — `id` tanpa prefix `<project>/`, mis. `fase-0/hukum-ohm-minggu-1`.
  - `assertFilesExist(materi: MateriEntry[], publicDir: string): void` — throw `Error` berisi `file` yang hilang.

- [ ] **Step 1:** `npm create astro@latest` (template minimal, TS strict) di root repo; tambah `vitest`, `node-html-parser`. Skrip: `test:unit` = `vitest run`, `test:build` = `node --test tests/build/`, `test` = keduanya setelah `build`.
- [ ] **Step 2: Tulis test gagal** `tests/unit/tree.test.ts`:
  - `buildTree` mengelompokkan per fase naik; dalam fase urut `urutan` lalu `judul`.
  - nama fase dari `project.data.fase`, fallback `"Fase 2"`.
  - materi `dokumen` tanpa `fase` masuk `rujukan`.
  - materi project lain diabaikan; project tanpa materi → `{rujukan: [], fase: []}`.
  - `materiSlug({id:'devops/fase-0/linux'})` → `'fase-0/linux'`.
  `tests/unit/validate.test.ts`: `assertFilesExist` throw dengan pesan memuat `elektronika/x.html` bila file hilang; tidak throw bila ada (pakai tmpdir).
- [ ] **Step 3:** `npm run test:unit` → FAIL (modul tidak ada).
- [ ] **Step 4:** Implementasi `src/lib/tree.ts`, `src/lib/validate.ts`; `src/content.config.ts` dengan `glob` loader: `projects` dari `src/content/projects/*.md`, `materi` dari `src/content/materi/**/*.md`; `project` pakai `reference('projects')`; refine: `tipe==='html'` ⇒ `file` wajib, `tipe==='html'` ⇒ `fase` wajib.
- [ ] **Step 5:** `npm run test:unit` → PASS.
- [ ] **Step 6: Commit** `feat: scaffold astro, skema konten, buildTree`

### Task 2: Halaman dan tata letak

**Files:**
- Create: `src/layouts/Base.astro`, `src/styles/global.css`, `src/pages/index.astro`, `src/pages/[project]/index.astro`, `src/pages/[project]/[...slug].astro`, fixture konten sementara di `src/content/` (2 project, 1 html dengan nama file sama di kedua project, 1 dokumen, + `public/materi/` dummy HTML), `tests/build/pages.test.mjs`

**Interfaces:**
- Consumes: `buildTree`, `materiSlug`, `assertFilesExist` (Task 1).
- Produces: URL `/`, `/<project>/`, `/<project>/<materiSlug>/`; HTML materi di `/materi/<file>`.

- [ ] **Step 1: Tulis test gagal** `tests/build/pages.test.mjs` (baca `dist/`):
  - `dist/index.html` memuat judul "Catatan Belajar" dan satu link per project ke `/<project>/`.
  - `dist/<project>/index.html` memuat heading tiap fase dan link materi berurutan; dokumen ada di bagian "Rujukan"; project tanpa materi memuat "Belum ada materi".
  - halaman materi html memuat `<iframe src="/materi/<file>">`, link "← " ke `/<project>/`, link "Buka layar penuh" ke `/materi/<file>`; "Lihat chat asli" hanya bila `chat` ada.
  - halaman dokumen merender Markdown (mis. `<h2>` dari body) tanpa iframe.
  - materi bernama sama di dua project → dua file `dist/` berbeda.
  - `dist/materi/<file>` byte-identik dengan `public/materi/<file>`.
- [ ] **Step 2:** `npm run build && npm run test:build` → FAIL.
- [ ] **Step 3:** Implementasi halaman. `getStaticPaths` di `[...slug].astro` dari koleksi `materi`; panggil `assertFilesExist` di `index.astro` frontmatter (sekali saat build). Halaman materi html: bilah atas tetap (tinggi ±48px) + iframe `width:100%; height:calc(100dvh - bilah)`, tanpa `sandbox` (materi butuh script, font, localStorage). Gunakan skill `frontend-design` untuk arah visual: tenang, rak buku, terang/gelap via `prefers-color-scheme`.
- [ ] **Step 4:** build + test:build → PASS. `npm run dev`, cek manual di lebar 375px & 1280px.
- [ ] **Step 5: Commit** `feat: halaman beranda, project, materi`

### Task 3: Isi awal dari artifact

**Files:**
- Create: `src/content/projects/elektronika.md`, `src/content/projects/devops.md`, `src/content/materi/elektronika/fase-0/hukum-ohm-minggu-1.md`, `src/content/materi/devops/fase-0/linux-jaringan-git.md`, `src/content/materi/devops/silabus-docker-kubernetes.md`, `public/materi/elektronika/fase-0/hukum-ohm-minggu-1.html`, `public/materi/devops/fase-0/linux-jaringan-git.html`
- Delete: fixture Task 2 (pindahkan fixture yang dibutuhkan test ke `tests/fixtures/` dan arahkan test build ke konten nyata).

- [ ] **Step 1:** Ambil HTML lengkap versi live: artifact `695d89ce-d3ff-4446-96ac-86842d272f63` dan `703401c1-a9f5-40ea-969e-0605577a9390` (baca semua bagian, gabung tanpa menambah/menghapus baris). Ambil silabus `619eb1ad-a977-4d30-a1f8-f466d48c3cc8` sebagai Markdown ke body file dokumen.
- [ ] **Step 2:** Cari `window.claude`, `claude.`, `artifact` storage API, `sendPrompt` di kedua HTML. Catat temuan; bila ada, tulis di README bagian "Catatan kompatibilitas" dan laporkan ke pemilik — jangan ubah file.
- [ ] **Step 3:** Isi frontmatter (judul & deskripsi dari artifact; `fase: 0`, `urutan: 1`; `chat` kosong). Project: Elektronika ("Dasar elektronika: tegangan, arus, rangkaian", urutan 1), DevOps ("Docker sampai Kubernetes", urutan 2), masing-masing `fase: [{nomor: 0, nama: "Fondasi"}]`.
- [ ] **Step 4:** Perbarui `tests/build/pages.test.mjs`: 3 materi nyata ada di URL yang diharapkan; html byte-identik.
- [ ] **Step 5:** build + semua test → PASS.
- [ ] **Step 6: Commit** `content: isi awal 3 materi`

### Task 4: Cek di browser, README, push

**Files:**
- Create: `README.md`, `tests/e2e/materi.spec.mjs`

- [ ] **Step 1:** Playwright (chromium) terhadap `astro preview`: untuk tiap materi html, buka halaman materi dan halaman layar penuh; tidak ada `pageerror`; iframe berisi `<h1>` materi; ubah satu kontrol input (slider/input pertama) di dalam iframe tanpa error. Halaman dibuka di viewport 375×812 tanpa scroll horizontal pada bilah atas.
- [ ] **Step 2:** Jalankan → PASS (bila gagal karena fitur khusus claude.ai yang tercatat di Task 3, kecualikan dengan komentar alasan).
- [ ] **Step 3:** `README.md` (Indonesia): apa ini; jalankan lokal; cara menambah materi (4 langkah spec); menambah project; deploy Cloudflare Pages (Connect to Git → repo → preset Astro → build `npm run build` → output `dist`); catatan kompatibilitas.
- [ ] **Step 4: Commit** `docs: README & e2e`; push `main` (`git -c push.negotiate=true push -u origin main`). Bila push ditolak, laporkan ke pemilik.
