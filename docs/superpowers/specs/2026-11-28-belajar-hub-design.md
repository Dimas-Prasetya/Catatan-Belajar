# Desain: Web "Belajar" — portal hasil belajar

Tanggal: 2026-11-28
Status: draf, menunggu persetujuan

## Maksud dan alasan

Pemilik punya beberapa project belajar di claude.ai. Hasil tiap chat belajar
sudah berupa artifact (halaman HTML interaktif dengan simulator, grafik, kuis;
kadang dokumen Docs). claude.ai tidak bisa membuat project bertingkat, jadi
materinya tersebar. Web ini menyatukan semua **hasil** belajar dalam satu
tempat yang rapi: Induk → Project Anak → Fase → Materi.

## Sasaran

- Satu situs statis publik, di-hosting di **Cloudflare Pages**, dibangun dengan **Astro**.
- Dua project anak awal: **Elektronika** dan **DevOps (Docker → Kubernetes)**.
- Materi dikelompokkan per **fase**; tiap fase berisi materi berurutan (minggu/topik).
- Materi HTML ditampilkan **apa adanya**, simulator/kuis tetap berfungsi.
- Materi bertipe dokumen (silabus) disimpan sebagai **Markdown** dan dirender sebagai halaman.
- Tiap materi punya metadata: judul, deskripsi, project, fase, urutan, link ke chat asli di claude.ai (opsional).
- Menambah materi = taruh file + isi metadata singkat + push. Tidak perlu menyentuh kode.
- Isi awal: 3 artifact yang sudah ada (lihat "Isi awal").

## Bukan sasaran

- Tidak menyimpan transkrip chat. Tidak memproses file export JSON.
- Tidak ada sinkronisasi otomatis dengan claude.ai; update manual.
- Tidak ada login / pembatasan akses (situs publik).
- Tidak ada fitur chat / Claude API.
- Tidak menulis ulang artifact jadi komponen Astro/MDX.

## Anti-sasaran (gagal walau "jalan")

- Simulator atau kuis di dalam materi rusak / berubah perilaku karena dibungkus situs.
- Menambah materi baru butuh edit kode atau langkah yang rumit.
- Tampilan materi tertimpa CSS situs (atau sebaliknya).

## Batasan

- Situs statis (output `static`), cocok untuk Cloudflare Pages (build `npm run build`, output `dist`).
- Artifact HTML adalah file mandiri; sebagian memuat font dari Google Fonts (CDN) — boleh.
- Artifact punya tema terang/gelap sendiri (`prefers-color-scheme` / `data-theme`).
- Bahasa antarmuka: Indonesia.

## Pendekatan yang dipertimbangkan

1. **Astro sebagai rangka + HTML materi utuh** — *dipilih pemilik.* Navigasi dibangun
   otomatis dari Content Collections; HTML materi disajikan tanpa diubah. Perlu build
   (dijalankan Cloudflare), tapi menambah materi paling mudah dan skala baik.
2. **HTML murni + `katalog.json`** — tanpa build, tapi setiap materi didaftar manual dan
   Markdown harus dirender di browser; repot saat materi bertambah.
3. **Ubah artifact jadi komponen MDX** — dicoret: menulis ulang simulator yang sudah
   jalan menambah kerja dan risiko merusaknya.

## Yang sudah diputuskan

- Struktur: Induk ("Belajar") → Project Anak → Fase → Materi.
- Hanya hasil, bukan transkrip; tiap materi boleh punya link ke chat asli.
- Astro, Cloudflare Pages, publik.
- Isi awal diambil langsung dari artifact pemilik oleh Claude.
- Repo: `github.com/Dimas-Prasetya/catatan-belajar` (publik). Claude push kode ke
  sana; pemilik menghubungkan repo ke Cloudflare Pages sendiri (panduan di README).
- Nama situs *(keputusan Claude)*: "Catatan Belajar", mengikuti nama repo.

## Rancangan

### Struktur konten

```
src/content/
  projects/                  # satu file per project anak
    elektronika.md           # judul, deskripsi, urutan, warna/ikon
    devops.md
  materi/                    # satu entri metadata per materi
    elektronika/fase-0/hukum-ohm-minggu-1.md
    devops/fase-0/linux-jaringan-git.md
    devops/silabus-docker-kubernetes.md   # tipe "dokumen": isi Markdown di body
public/materi/               # file HTML artifact, tidak diubah
  elektronika/fase-0/hukum-ohm-minggu-1.html
  devops/fase-0/linux-jaringan-git.html
```

Frontmatter materi (divalidasi skema Zod di `content.config`):

```yaml
judul: Hukum Ohm · Minggu 1
deskripsi: Tegangan, arus, hambatan, daya; simulator, grafik V–I, kuis.
project: elektronika          # referensi ke collection projects
fase: 0                       # angka; nama fase opsional di project
urutan: 1
tipe: html                    # html | dokumen
file: elektronika/fase-0/hukum-ohm-minggu-1.html   # wajib bila tipe html
chat: https://claude.ai/chat/...   # opsional
tanggal: 2026-11-02           # opsional
```

Untuk `tipe: dokumen`, isi Markdown di body file metadata itu sendiri.

Fase: nama tiap fase (mis. "Fase 0 · Dasar") didefinisikan di frontmatter project
(`fase: [{nomor: 0, nama: "Dasar"}]`); bila tidak ada, tampil "Fase N".

### Halaman

- `/` — beranda: judul situs, kartu per project anak (judul, deskripsi, jumlah materi).
- `/[project]/` — daftar fase, tiap fase berisi daftar materi berurutan (judul, deskripsi,
  label tipe); dokumen tanpa fase (silabus) tampil di atas sebagai "Rujukan".
- `/[project]/[slug]/` — halaman materi:
  - `html`: bilah tipis di atas (← kembali ke project, judul, "buka layar penuh",
    "lihat chat asli" bila ada) + `<iframe>` setinggi sisa layar yang memuat file di
    `public/materi/...`. Iframe menjaga CSS/JS materi terisolasi dari situs.
  - `dokumen`: Markdown dirender dalam tata letak situs.
- "Buka layar penuh" = link langsung ke file HTML mentah.

### Tampilan

Sederhana dan tenang, cocok sebagai rak buku: tipografi rapi, kartu, dukung terang/gelap
mengikuti sistem. Detail visual diserahkan ke pembangun (gunakan skill frontend-design).

### Alur menambah materi (README, bahasa Indonesia)

1. Di claude.ai, unduh artifact sebagai HTML (atau minta Claude mengambilkannya).
2. Taruh di `public/materi/<project>/fase-<n>/<nama>.html`.
3. Buat `src/content/materi/<project>/fase-<n>/<nama>.md` berisi frontmatter.
4. `git push` → Cloudflare Pages build otomatis.
Juga: cara menambah project anak baru, cara menjalankan lokal (`npm run dev`),
dan pengaturan Cloudflare Pages (framework preset Astro, build `npm run build`, output `dist`).

### Isi awal

| Artifact | Slug artifact | Project | Fase | Tipe |
|---|---|---|---|---|
| Hukum Ohm · Minggu 1 | `695d89ce-d3ff-4446-96ac-86842d272f63` (versi `1793638000-0ce2`) | elektronika | 0 | html |
| Fase 0 · Linux, Jaringan, Git | `703401c1-a9f5-40ea-969e-0605577a9390` (versi `1795850447-80d3`) | devops | 0 | html |
| Silabus belajar Docker sampai Kubernetes | `619eb1ad-a977-4d30-a1f8-f466d48c3cc8` (Docs) | devops | — (rujukan) | dokumen |

Claude mengambil HTML lengkap (versi live) via akses artifact, dan isi silabus via
Docs (ekspor Markdown). Field `chat` dibiarkan kosong untuk isi awal *(keputusan Claude:
pemilik bisa mengisinya nanti; field opsional)*.

Fitur khusus claude.ai *(keputusan Claude)*: saat mengambil, cari pemakaian
`window.claude`, API penyimpanan artifact, atau sejenisnya. Bila tidak ada, lanjut.
Bila ada, materi tetap disalin utuh, fitur itu dicatat di README sebagai "tidak jalan
di luar claude.ai", dan pemilik diberi tahu untuk memutuskan — tidak ada fallback yang
disuntikkan, dan verifikasi untuk fitur itu dianggap dikecualikan.

## Diserahkan ke pembangun

- Detail visual, warna, ikon, font situs.
- Nama slug dan URL persisnya.
- Apakah ada pencarian sederhana (boleh ditunda).
- Tinggi iframe / perilaku di layar kecil, asalkan materi tetap nyaman dipakai.

## Verifikasi

- `npm run build` sukses; validasi skema menolak frontmatter salah dengan pesan jelas.
- Buka situs lokal: tiap simulator/kuis di 3 materi awal berfungsi di dalam iframe dan
  di mode layar penuh; tidak ada error konsol baru.
- Navigasi Induk → Anak → Materi → kembali berjalan; tampilan terang/gelap OK; layar HP OK.
