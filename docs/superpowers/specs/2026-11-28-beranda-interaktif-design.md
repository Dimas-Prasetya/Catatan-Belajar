# Desain: Beranda interaktif & gaya baru

Tanggal: 2026-11-28 · Status: disetujui pemilik (chat) · Menyambung `2026-11-28-belajar-hub-design.md`

## Maksud
Situs sudah live (Cloudflare Workers). Pemilik ingin tampilan situs senada dengan materi-materinya
dan beranda/halaman project yang lebih interaktif. Progres belajar hanya untuk pemilik; pengunjung
lain cukup membaca.

## Sasaran
1. **Gaya visual** mengikuti materi (mis. "Fase 0 · Linux, Jaringan, Git"): Figtree (teks) +
   JetBrains Mono (meta/kode) dari Google Fonts; chip warna kategori (`color-mix` seperti di materi);
   pita penuh per bagian (`.band`, `.band.alt`); konten maks ±1100px di beranda, ±760px di daftar;
   terang/gelap mengikuti sistem (`light-dark()` / `prefers-color-scheme`). Boleh terasa "rapi modern".
2. **Cari & filter** (semua pengunjung) di beranda: kotak cari (judul + deskripsi + nama project,
   tanpa beda huruf besar/kecil & aksen) dan filter Semua / Interaktif / Dokumen. Saat ada kueri
   atau filter ≠ Semua, kartu project diganti daftar hasil; tanpa hasil → "Tidak ada materi yang cocok."
3. **Peta jalan fase** (semua pengunjung) di atas halaman project: timeline horizontal semua fase di
   frontmatter project (`fase: [{nomor, nama}]`). Fase yang punya materi = tersedia (tautan ke
   bagiannya, `#fase-N`); fase tanpa materi = redup, label "akan datang". Di HP menumpuk/scroll horizontal.
   Fase yang punya materi tapi tidak terdaftar di frontmatter tetap tampil (label "Fase N").
4. **Mode pemilik** (tanpa login): `?mode=saya` menyimpan `localStorage['cb:owner']='1'`;
   `?mode=pembaca` menghapusnya. Hanya dalam mode pemilik:
   - **Progres**: kotak centang "selesai" di tiap materi (daftar project & hasil cari), tombol
     "Tandai selesai / Selesai ✓" di bilah atas halaman materi; bar progres per project (beranda)
     dan per fase (halaman project, juga titik timeline terisi bila fase selesai semua).
     Disimpan `localStorage['cb:done']` = JSON array id materi.
   - **Lanjutkan belajar**: membuka halaman materi menyimpan `localStorage['cb:last']` =
     `{id, judul, project, url, at}`; beranda menampilkan kartu "Lanjutkan belajar: <judul>".
   Pengunjung biasa: tidak ada kontrol progres, tidak ada yang ditulis ke localStorage.
5. DevOps `fase` diisi 0–7: 0 Fondasi, 1 Docker dasar, 2 Docker Compose & project nyata,
   3 CI/CD & registry, 4 Monitoring & logging, 5 Keamanan container, 6 Kubernetes, 7 Lanjutan.
   Elektronika tetap hanya Fase 0.

## Bukan sasaran
Sinkron antar perangkat; login; analitik; mengubah file materi; framework UI baru.

## Anti-sasaran
- Pengunjung melihat kontrol progres atau localStorage mereka ditulis.
- Situs tidak bisa dipakai tanpa JavaScript (daftar & tautan harus tetap ada di HTML statis;
  JS hanya menambah fitur).
- localStorage rusak/tidak tersedia membuat halaman error (harus try/catch, anggap kosong).

## Pendekatan
- **Dipilih:** JS biasa (`<script>` Astro, dibundel) + fungsi murni di `src/lib/` yang diuji unit.
- Dicoret: React/Svelte island (berat untuk fitur kecil); Cloudflare KV (butuh login, situs publik).

## Batasan
Tetap statis; `npm run build` → `dist`; test unit/build/e2e yang ada tetap lulus (diperbarui bila
markup berubah); file `public/materi/**` byte-identik; bahasa Indonesia.

## Diserahkan ke pembangun
Detail visual dalam bahasa gaya di atas; ikon (SVG inline sederhana); animasi halus (hormati
`prefers-reduced-motion`).
