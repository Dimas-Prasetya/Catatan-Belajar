---
judul: Silabus belajar Docker sampai Kubernetes
deskripsi: Peta 8 fase belajar dari Linux dasar sampai Kubernetes, dengan latihan dan tanda selesai tiap fase.
project: devops
urutan: 1
tipe: dokumen
---

## Tujuan dan cara memakai silabus

Target akhirnya: setiap project yang Anda kerjakan sudah ter-containerize, otomatis di-build dan di-deploy lewat CI/CD, bisa dimonitor, aman, dan siap dipindah ke Kubernetes kalau skalanya membesar. Totalnya sekitar 4–5 bulan dengan waktu belajar 1–2 jam per hari.

- Kerjakan fase secara berurutan. Tiap fase punya topik, latihan praktik, dan tanda selesai.
- Pakai satu project nyata milik Anda sebagai bahan latihan dari fase 2 sampai fase 7, supaya hasil belajarnya langsung terpakai.
- Fase 6 (Kubernetes) baru dimulai setelah fase 2–4 benar-benar lancar. Kubernetes jauh lebih mudah dipahami kalau dasar container, jaringan, dan monitoring sudah kuat.
- Tidak semua project perlu Kubernetes. Untuk aplikasi kecil sampai menengah di satu atau dua server, Docker Compose + CI/CD + monitoring sudah cukup.

## Peta jalan

*Diagram peta jalan interaktif ada di [dokumen aslinya](https://claude.ai/artifact/D4AQkeNzhwCBmDTWbhFL55).*

Fase 0–3 membuat Docker langsung terpakai di project Anda. Fase 4–7 menyiapkannya untuk produksi dan skala besar.

## Fase 0: prasyarat Linux, jaringan, dan Git (1–2 minggu)

Docker berjalan di atas Linux. Hampir semua error Docker sebenarnya error Linux atau jaringan, jadi fase ini menghemat banyak waktu di fase berikutnya.

Topik:

1. Linux dasar: navigasi file, permission (`chmod`, `chown`), user dan group, package manager `apt`, proses (`ps`, `top`, `kill`), service dengan `systemctl`.
2. Shell: pipe, redirect, variabel environment, menulis script bash sederhana.
3. Jaringan: IP, port, DNS, HTTP/HTTPS, `curl`, `ss -tulpn`, konsep localhost vs IP publik.
4. Akses server: SSH, SSH key, firewall `ufw`.
5. Git: commit, branch, merge, pull request, file `.gitignore`.

Latihan: sewa VPS kecil atau pakai VM Ubuntu lokal. Login lewat SSH key, buat user non-root, aktifkan firewall, lalu deploy aplikasi sederhana tanpa Docker. Langkah terakhir ini penting supaya Anda merasakan masalah yang nanti diselesaikan Docker.

Tanda selesai: Anda bisa mengecek kenapa sebuah port tidak bisa diakses dan membaca log service dengan `journalctl`.

## Fase 1: Docker dasar (2 minggu)

Di fase ini Anda memahami cara kerja Docker dan nyaman memakai CLI-nya.

Topik:

1. Konsep: container vs VM, kernel host, image, layer, registry (sudah dibahas di chat sebelumnya).
2. Instalasi Docker Engine di Ubuntu dan menjalankan Docker tanpa `sudo` (grup `docker`).
3. Perintah inti: `docker run`, `ps`, `logs`, `exec`, `stop`, `rm`, `images`, `pull`, `inspect`, `stats`.
4. Opsi `docker run` yang paling sering dipakai: `-d`, `-p`, `-e`, `--name`, `--rm`, `-v`, `--restart`.
5. Menulis Dockerfile pertama: `FROM`, `WORKDIR`, `COPY`, `RUN`, `ENV`, `EXPOSE`, `CMD` vs `ENTRYPOINT`.
6. Penyimpanan: volume vs bind mount, dan kenapa data di dalam container hilang saat container dihapus.
7. Jaringan: bridge network, network buatan sendiri, container saling memanggil lewat nama.
8. Bersih-bersih: `docker system df` dan `docker system prune`.

Latihan:

- Jalankan `nginx`, `postgres`, dan `redis` dari Docker Hub. Hubungkan ke database dari aplikasi di laptop.
- Buat Dockerfile untuk aplikasi “hello world” di bahasa yang Anda pakai, lalu jalankan.
- Hapus container PostgreSQL lalu buat ulang. Pastikan datanya tetap ada karena memakai volume.

Tanda selesai: Anda bisa men-debug container yang langsung mati dengan `docker logs` dan `docker exec`.

## Fase 2: Docker untuk project nyata dan Docker Compose (3 minggu)

Fase ini yang paling penting untuk pekerjaan sehari-hari. Hasilnya adalah template Docker yang bisa Anda pakai ulang di setiap project.

Topik:

1. Best practice Dockerfile:
   - Base image kecil dan versinya dikunci (misalnya `node:22-alpine` atau `python:3.12-slim`, jangan `latest`).
   - Urutan instruksi yang ramah cache: salin file dependency dulu, install, baru salin source code.
   - Multi-stage build: stage build berisi compiler dan tool, stage akhir hanya berisi hasil build.
   - File `.dockerignore` untuk `node_modules`, `.git`, `.env`, dan sejenisnya.
   - Menjalankan aplikasi sebagai user non-root.
   - `HEALTHCHECK` agar Docker tahu aplikasi benar-benar sehat.
2. Konfigurasi ala 12-factor app: semua setting lewat environment variable, file `.env` tidak pernah di-commit.
3. Docker Compose: `services`, `networks`, `volumes`, `depends_on` dengan kondisi healthy, `restart`, `env_file`, profiles.
4. Workflow development: hot reload dengan bind mount, file `compose.override.yml` untuk lokal.
5. Reverse proxy di depan aplikasi: Nginx, Traefik, atau Caddy, plus HTTPS otomatis.
6. Logging dasar: aplikasi menulis log ke stdout/stderr, dan membatasi ukuran log dengan opsi `max-size`.
7. Backup dan restore volume database.

Latihan: containerize satu project Anda secara lengkap, yaitu aplikasi + database + cache + reverse proxy dalam satu `compose.yml`. Deploy ke VPS dari fase 0 dengan HTTPS.

Tanda selesai: orang lain bisa clone repo Anda lalu menjalankan seluruh aplikasi hanya dengan `docker compose up`.

## Fase 3: CI/CD dan registry (2 minggu)

Tujuannya: setiap push ke Git otomatis dites, di-build menjadi image, disimpan di registry, lalu di-deploy, tanpa langkah manual.

Topik:

1. Registry: Docker Hub, GitHub Container Registry (GHCR), atau registry cloud (ECR, GCR/Artifact Registry). Pahami juga private registry.
2. Strategi tag image: tag dengan commit SHA atau versi semver. Jangan hanya mengandalkan `latest`.
3. Pipeline CI dengan GitHub Actions (atau GitLab CI): lint → test → build image → scan keamanan → push ke registry.
4. Cache build di CI dan multi-platform build (`amd64` + `arm64`) dengan `docker buildx`.
5. Deploy otomatis ke VPS: lewat SSH (`docker compose pull && docker compose up -d`), atau dengan alat seperti Watchtower atau Kamal.
6. Pemisahan environment: development, staging, production, masing-masing dengan konfigurasi dan secret sendiri.
7. Menyimpan secret di CI (GitHub Secrets) dan tidak menaruhnya di dalam image.

Latihan: buat pipeline untuk project fase 2. Setiap merge ke branch `main` menghasilkan image baru di GHCR dan otomatis ter-deploy ke server staging.

Tanda selesai: Anda tidak pernah lagi build atau upload manual ke server.

## Fase 4: monitoring dan logging (2 minggu)

Fase ini menjawab dua pertanyaan: “apakah aplikasi saya sehat sekarang?” dan “apa yang terjadi saat error tadi malam?”. Observability punya tiga pilar: metrik, log, dan trace.

Topik:

1. Metrik dengan Prometheus: konsep scrape, exporter, dan query PromQL dasar.
2. Exporter: Node exporter (server), cAdvisor (container), exporter database seperti `postgres_exporter`.
3. Endpoint `/metrics` di aplikasi Anda memakai library Prometheus untuk bahasa yang Anda pakai.
4. Dashboard dengan Grafana: import dashboard siap pakai, lalu buat dashboard sendiri.
5. Alerting: Alertmanager atau alert Grafana yang dikirim ke Telegram, Slack, atau email.
6. Log terpusat: Grafana Loki + Promtail/Alloy, atau ELK/OpenSearch untuk skala besar.
7. Tracing (opsional di awal): OpenTelemetry + Grafana Tempo atau Jaeger.
8. Uptime monitoring dari luar server, misalnya Uptime Kuma.

Latihan: tambahkan stack monitoring ke project fase 2 (Prometheus, Grafana, cAdvisor, Node exporter, Loki). Buat satu alert, misalnya “CPU container > 80% selama 5 menit” atau “aplikasi down”, yang dikirim ke HP Anda.

Tanda selesai: Anda tahu ada masalah dari alert, bukan dari laporan pengguna.

## Fase 5: keamanan container (1–2 minggu)

Container tidak otomatis aman. Fase ini membiasakan Anda membangun keamanan sejak Dockerfile ditulis.

Topik:

1. Scan kerentanan image dengan Trivy, Docker Scout, atau Grype, lalu jalankan otomatis di pipeline CI.
2. Image minimal: `alpine`, `slim`, `distroless`. Semakin sedikit isi image, semakin kecil celah serangannya.
3. Prinsip least privilege: user non-root, `--read-only` filesystem, `cap_drop: [ALL]`, `no-new-privileges`.
4. Pengelolaan secret: Docker secrets atau environment variable dari secret manager, tidak pernah ditulis di Dockerfile atau di-commit ke Git.
5. Jaringan: hanya buka port yang perlu. Database tidak boleh terekspos ke internet.
6. Hati-hati dengan Docker socket: memberi akses `/var/run/docker.sock` ke container sama dengan memberi akses root ke server.
7. Update rutin base image dan dependency, misalnya otomatis dengan Dependabot atau Renovate.
8. Hardening server: SSH key saja, firewall, fail2ban, update OS otomatis.

Latihan: scan image project Anda, perbaiki temuan dengan tingkat “critical” dan “high”, lalu buat pipeline gagal kalau ada temuan critical baru.

Tanda selesai: hasil scan image produksi Anda bersih dari temuan critical.

## Fase 6: Kubernetes (4–6 minggu)

Kubernetes adalah orkestrator, yaitu “manajer” yang menjalankan banyak container di banyak server sekaligus: mengatur penempatan, me-restart yang mati, menambah replika saat ramai, dan update tanpa downtime. Pakai Kubernetes ketika satu server dengan Compose sudah tidak cukup, atau ketika tim/kantor Anda memang memakainya.

Topik:

1. Arsitektur: control plane, worker node, kubelet, etcd. Cukup pahami konsepnya.
2. Cluster lokal untuk belajar: kind, minikube, atau k3d. Alat utamanya `kubectl`.
3. Objek inti:
   - Pod, Deployment, ReplicaSet.
   - Service (ClusterIP, NodePort, LoadBalancer).
   - Ingress atau Gateway API untuk akses HTTP dari luar.
   - ConfigMap dan Secret.
   - Namespace.
4. Kesehatan dan sumber daya: liveness/readiness/startup probe, resource requests dan limits.
5. Penyimpanan: PersistentVolume, PersistentVolumeClaim, StorageClass, StatefulSet untuk database.
6. Deployment: rolling update, rollback, Horizontal Pod Autoscaler.
7. Debugging: `kubectl get`, `describe`, `logs`, `exec`, `port-forward`, membaca events.
8. Monitoring di Kubernetes: kube-prometheus-stack (Prometheus + Grafana + alert siap pakai).
9. Keamanan dasar: RBAC, NetworkPolicy, Pod Security Standards.

Latihan: pindahkan project fase 2 dari Compose ke cluster kind di laptop, lalu ke cluster k3s di VPS. Buktikan rolling update dan rollback berjalan tanpa downtime.

Tanda selesai: Anda bisa menjelaskan jalur request dari internet → Ingress → Service → Pod, dan memperbaiki Pod yang `CrashLoopBackOff`.

Opsional: sertifikasi CKAD (untuk developer) atau CKA (untuk administrator) dari CNCF bisa jadi target akhir fase ini.

## Fase 7: lanjutan — Helm, GitOps, Terraform, cloud (berkelanjutan)

Setelah Kubernetes, kemampuan berikut yang paling bernilai adalah membuat seluruh infrastruktur tercatat sebagai kode dan ter-deploy otomatis. Pilih sesuai kebutuhan project, tidak harus semuanya.

| Topik | Untuk apa | Alat yang umum |
| --- | --- | --- |
| Package manager Kubernetes | Membungkus manifest menjadi chart yang bisa dipakai ulang per environment | Helm, Kustomize |
| GitOps | Cluster otomatis menyamakan diri dengan isi repo Git, rollback cukup `git revert` | Argo CD, Flux |
| Infrastructure as Code | Membuat server, jaringan, database cloud lewat kode, bukan klik di dashboard | Terraform / OpenTofu, Pulumi |
| Configuration management | Menyiapkan banyak server dengan konfigurasi yang sama | Ansible |
| Cloud dan managed Kubernetes | Cluster tanpa mengurus control plane sendiri | AWS EKS, Google GKE, Azure AKS, DigitalOcean DOKS |
| Secret management | Menyimpan dan merotasi secret secara terpusat | HashiCorp Vault, External Secrets, Sealed Secrets |
| Service mesh (jika skala besar) | mTLS antar service, traffic splitting, observability otomatis | Istio, Linkerd |
| Platform alternatif yang lebih ringan | Deploy dari Git tanpa Kubernetes untuk project kecil | Kamal, Coolify, Dokku |

Urutan yang disarankan: Helm → Argo CD → Terraform → satu managed Kubernetes di cloud. Sisanya dipelajari ketika ada kebutuhan nyata.

## Standar setiap project: checklist

Centang daftar ini di setiap project baru. Setelah 2–3 project, jadikan template repo sendiri supaya project berikutnya tinggal salin.

Repo dan konfigurasi:

- [ ] `Dockerfile` multi-stage, base image versinya dikunci, berjalan sebagai user non-root
- [ ] `.dockerignore` dan `.gitignore` berisi `.env`, `node_modules`/`venv`, `.git`
- [ ] `compose.yml` untuk menjalankan seluruh stack secara lokal
- [ ] `.env.example` berisi daftar variabel tanpa nilai rahasia
- [ ] `README` berisi cara menjalankan project dengan satu perintah

Aplikasi:

- [ ] Endpoint health check (`/health`) dan `HEALTHCHECK` di Dockerfile
- [ ] Log ditulis ke stdout dalam format terstruktur (JSON)
- [ ] Endpoint `/metrics` untuk Prometheus
- [ ] Graceful shutdown saat menerima sinyal `SIGTERM`

Pipeline dan operasional:

- [ ] CI: lint, test, build, scan keamanan, push image dengan tag commit SHA
- [ ] Deploy otomatis ke staging, deploy ke production dengan persetujuan
- [ ] Dashboard Grafana dan minimal satu alert “aplikasi down”
- [ ] Backup database terjadwal dan sudah pernah dicoba restore
- [ ] Dependabot atau Renovate aktif untuk update dependency dan base image

## Sumber belajar

Dokumentasi resmi selalu jadi rujukan utama karena paling cepat diperbarui.

- [Docker Docs — Building best practices](https://docs.docker.com/build/building/best-practices/): pegangan untuk fase 1, 2, dan 5.
- [roadmap.sh — Docker Roadmap](https://roadmap.sh/docker): peta topik interaktif untuk mengecek apa yang belum dipelajari.
- [Kubernetes — Learn Kubernetes Basics](https://kubernetes.io/docs/tutorials/kubernetes-basics/): tutorial resmi untuk memulai fase 6.
- [Killercoda](https://killercoda.com/): lab Linux, Docker, dan Kubernetes langsung di browser, termasuk latihan CKA dan CKAD.
