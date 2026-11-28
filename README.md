# Catatan Belajar

Situs statis publik (Astro 5, dihosting di Cloudflare Workers) untuk menyimpan materi belajar dengan struktur Project → Fase → Materi. Materi berupa halaman HTML interaktif (dari Claude) atau dokumen Markdown.

Repo: https://github.com/Dimas-Prasetya/Catatan-Belajar

## Jalankan lokal

```bash
npm install
npm run dev       # server pengembangan
npm run build     # hasil ke dist/
npm run preview   # lihat hasil build
```

Tes:

```bash
npm test          # build + tes unit + tes build
npm run test:e2e  # Playwright (butuh chromium, terpisah dari npm test)
```

Untuk e2e, pasang browser dengan `npx playwright install --with-deps chromium`. Bila memakai Chrome sistem, set `CHROME_PATH=/usr/bin/google-chrome`.

## Menambah materi

1. Unduh artifact dari claude.ai sebagai HTML (atau minta Claude mengambilkannya).
2. Taruh di `public/materi/<project>/fase-<n>/<nama>.html`.
3. Tulis `src/content/materi/<project>/fase-<n>/<nama>.md` dengan frontmatter: `judul`, `deskripsi`, `project` (id project), `fase` (nomor, wajib untuk html), `urutan`, `tipe` (`html` atau `dokumen`), `file` (wajib untuk html; path relatif terhadap `public/materi`, mis. `elektronika/fase-0/nama.html`), serta opsional `chat` (tautan chat asli) dan `tanggal`. Untuk `tipe: dokumen` tidak perlu berkas HTML: isi Markdown-nya adalah badan berkas `.md` itu sendiri. Dokumen rujukan tanpa fase ditaruh langsung di folder project dan tampil di atas sebagai Rujukan.

   Fase baru: tambahkan `{ nomor, nama }` ke daftar `fase` project, kalau tidak fase itu hanya berlabel "Fase N".

   Peringatan: setiap materi `.md` harus berada di dalam folder project-nya, dan frontmatter `project` harus sama dengan nama folder itu.
4. Jalankan `npm test` agar halaman dan tautannya tervalidasi.
5. Commit dan push ke `main`; Cloudflare membangun ulang otomatis.

## Menambah project

Buat `src/content/projects/<id>.md` dengan frontmatter `judul`, `deskripsi`, `urutan`, dan opsional `fase` (daftar `{ nomor, nama }`). Lalu tambahkan materinya seperti di atas. Project muncul otomatis di beranda.

## Peta jalan

Halaman project menampilkan peta jalan semua fase. Untuk menambah fase, tambahkan `{ nomor, nama }` ke daftar `fase` di frontmatter `src/content/projects/<id>.md`. Fase yang sudah punya materi tampil sebagai tautan ke bagiannya; fase tanpa materi tampil redup berlabel "akan datang".

## Mode pemilik

Progres belajar hanya untuk pemilik situs, tanpa login:

- Aktifkan: buka situs dengan `?mode=saya` (mis. `https://<situs>/?mode=saya`) sekali di browser itu.
- Nonaktifkan: buka `?mode=pembaca`.

Dalam mode pemilik tampil kotak centang "Selesai" di tiap materi, tombol "Tandai selesai" di halaman materi, bar progres per project dan per fase, titik fase selesai di peta jalan, serta kartu "Lanjutkan belajar" di beranda. Pengunjung biasa tidak melihat kontrol ini dan tidak ada yang ditulis ke browser mereka.

Data (`cb:owner`, `cb:done`, `cb:last`) disimpan hanya di `localStorage` browser ini: tidak disinkronkan antar perangkat atau browser, dan hilang bila data situs dihapus.

## Deploy ke Cloudflare Workers

Konfigurasinya ada di `wrangler.jsonc` (menyajikan folder `dist` sebagai situs statis, dengan halaman 404 sendiri).

1. Workers & Pages → Create application → Import a repository (Connect to Git).
2. Pilih repo `Dimas-Prasetya/Catatan-Belajar`.
3. Build command: `npm run build`.
4. Deploy command: `npx wrangler deploy` (biasanya sudah terisi otomatis).
5. Save and Deploy. Situs tersedia di alamat `*.workers.dev`.

Bila build mengeluh soal versi Node, set environment variable `NODE_VERSION=22`.

## Catatan kompatibilitas

Semua materi saat ini berjalan di luar claude.ai. Materi yang memakai fitur khusus claude.ai (misalnya `window.claude`) tidak akan berfungsi di situs ini. Materi bisa diunduh dari claude.ai atau diminta langsung dari Claude.
