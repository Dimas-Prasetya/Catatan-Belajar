import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'node-html-parser';

const page = (p) => parse(readFileSync(`dist/${p}`, 'utf8'));
const hrefs = (root) => root.querySelectorAll('a').map((a) => a.getAttribute('href'));

const MATERI = [
  { project: 'elektronika', slug: 'fase-0/hukum-ohm-minggu-1', file: 'elektronika/fase-0/hukum-ohm-minggu-1.html' },
  { project: 'devops', slug: 'fase-0/linux-jaringan-git', file: 'devops/fase-0/linux-jaringan-git.html' },
];

test('beranda: judul dan satu link per project', () => {
  const root = page('index.html');
  assert.match(root.text, /Catatan Belajar/);
  const h = hrefs(root);
  for (const p of ['elektronika', 'devops']) {
    assert.equal(h.filter((x) => x === `/${p}/`).length, 1, p);
  }
});

test('project elektronika: Fase 0: Fondasi memuat hukum ohm, tanpa rujukan', () => {
  const root = page('elektronika/index.html');
  const headings = root.querySelectorAll('h2').map((h) => h.text.trim());
  assert.ok(headings.includes('Fase 0: Fondasi'));
  assert.ok(!headings.includes('Rujukan'));
  assert.ok(hrefs(root).includes('/elektronika/fase-0/hukum-ohm-minggu-1/'));
});

test('project devops: rujukan lebih dulu, lalu fase 0, berisi silabus', () => {
  const root = page('devops/index.html');
  const headings = root.querySelectorAll('h2').map((h) => h.text.trim());
  assert.ok(headings.includes('Fase 0: Fondasi'));
  assert.ok(headings.includes('Rujukan'));
  assert.ok(headings.indexOf('Rujukan') < headings.indexOf('Fase 0: Fondasi'));
  const h = hrefs(root);
  assert.ok(h.includes('/devops/fase-0/linux-jaringan-git/'));
  const rujukan = root.querySelectorAll('section').find((s) => s.querySelector('h2')?.text.trim() === 'Rujukan');
  assert.ok(rujukan.querySelector('a[href="/devops/silabus-docker-kubernetes/"]'));
});

test('materi html: iframe, kembali, layar penuh, tanpa chat', () => {
  for (const m of MATERI) {
    const root = page(`${m.project}/${m.slug}/index.html`);
    const iframe = root.querySelector('iframe');
    assert.equal(iframe.getAttribute('src'), `/materi/${m.file}`);
    assert.equal(iframe.getAttribute('sandbox'), undefined);
    const links = root.querySelectorAll('a');
    assert.ok(links.some((a) => a.getAttribute('href') === `/${m.project}/` && a.text.includes('← ')), m.slug);
    assert.ok(links.some((a) => a.getAttribute('href') === `/materi/${m.file}` && a.text.includes('Buka layar penuh')), m.slug);
    assert.ok(!root.text.includes('Lihat chat asli'), m.slug);
  }
});

test('dokumen silabus: markdown dirender, tanpa iframe, tautan dokumen asli', () => {
  const root = page('devops/silabus-docker-kubernetes/index.html');
  assert.equal(root.querySelector('iframe'), null);
  assert.ok(root.querySelectorAll('h2').length >= 3);
  assert.ok(hrefs(root).includes('https://claude.ai/artifact/D4AQkeNzhwCBmDTWbhFL55'));
  assert.ok(!root.text.includes('embedded content'));
});

test('html materi byte-identik', () => {
  for (const m of MATERI) {
    assert.ok(readFileSync(`dist/materi/${m.file}`).equals(readFileSync(`public/materi/${m.file}`)), m.file);
  }
});

test('404.html ada dan menaut ke beranda', () => {
  const root = page('404.html');
  assert.match(root.text, /Halaman tidak ditemukan/);
  assert.ok(hrefs(root).includes('/'));
});

test('daftar materi memuat label tipe', () => {
  const eo = page('elektronika/index.html');
  assert.ok(eo.querySelectorAll('.tipe').some((e) => e.text.trim() === 'Interaktif'));
  const dv = page('devops/index.html');
  const ruj = dv.querySelectorAll('section').find((s) => s.querySelector('h2')?.text.trim() === 'Rujukan');
  assert.equal(ruj.querySelector('.tipe').text.trim(), 'Dokumen');
});

test('project devops: peta jalan 8 fase, 1 tersedia, 7 akan datang', () => {
  const root = page('devops/index.html');
  assert.equal(root.querySelectorAll('.roadmap li').length, 8);
  assert.equal(root.querySelectorAll('.roadmap a[href="#fase-0"]').length, 1);
  assert.equal(root.querySelectorAll('.roadmap a').length, 1);
  assert.equal(root.querySelectorAll('.roadmap li').filter((li) => li.text.includes('akan datang')).length, 7);
  assert.equal(root.querySelector('.roadmap li[data-fase="3"]').getAttribute('data-fase'), '3');
});

test('beranda: indeks pencarian JSON berisi 3 materi, kotak cari ada', () => {
  const root = page('index.html');
  const items = JSON.parse(root.querySelector('script#search-index').text);
  assert.equal(items.length, 3);
  for (const k of ['id', 'judul', 'deskripsi', 'project', 'projectJudul', 'tipe', 'url']) assert.ok(k in items[0], k);
  assert.ok(root.querySelector('input[type="search"]'));
  assert.equal(root.querySelectorAll('[aria-pressed]').length, 3);
  assert.ok(root.querySelector('ul#search-results[hidden]'));
  assert.equal(root.querySelectorAll('[data-project-id]').length, 2);
});

test('tepat satu <main> per halaman', () => {
  for (const f of ['index.html', 'devops/index.html', 'devops/fase-0/linux-jaringan-git/index.html', 'devops/silabus-docker-kubernetes/index.html', '404.html']) {
    const html = readFileSync(`dist/${f}`, 'utf8');
    assert.equal((html.match(/<main[\s>]/g) || []).length, 1, f);
  }
});

test('beranda: pencarian tersembunyi tanpa JS, ada status aria-live, tanpa lompatan h1 → h3', () => {
  const root = page('index.html');
  assert.ok(root.querySelector('.search[hidden]'));
  assert.equal(root.querySelector('#search-status').getAttribute('aria-live'), 'polite');
  assert.equal(root.querySelectorAll('h3').length, 0);
  assert.equal(root.querySelectorAll('[data-project-id] h2').length, 2);
});
