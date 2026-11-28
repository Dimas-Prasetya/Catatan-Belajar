import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { parse } from 'node-html-parser';

const page = (p) => parse(readFileSync(`dist/${p}`, 'utf8'));
const hrefs = (root) => root.querySelectorAll('a').map((a) => a.getAttribute('href'));

test('beranda: judul dan satu link per project', () => {
  const root = page('index.html');
  assert.match(root.text, /Catatan Belajar/);
  const h = hrefs(root);
  for (const p of ['contoh-a', 'contoh-b', 'contoh-kosong']) {
    assert.equal(h.filter((x) => x === `/${p}/`).length, 1, p);
  }
});

test('project: fase, materi berurutan, rujukan', () => {
  const root = page('contoh-a/index.html');
  const headings = root.querySelectorAll('h2').map((h) => h.text.trim());
  assert.ok(headings.some((t) => t.includes('Dasar')));
  assert.ok(headings.some((t) => t.includes('Lanjutan')));
  assert.ok(headings.indexOf(headings.find((t) => t.includes('Dasar'))) < headings.indexOf(headings.find((t) => t.includes('Lanjutan'))));
  assert.ok(headings.includes('Rujukan'));
  const h = hrefs(root);
  const i = h.indexOf('/contoh-a/lampu/');
  const j = h.indexOf('/contoh-a/resistor/');
  const k = h.indexOf('/contoh-a/glosarium/');
  assert.ok(i >= 0 && j > i && k > j, `urutan ${i} ${j} ${k}`);
  const rujukan = root.querySelectorAll('section').find((s) => s.querySelector('h2')?.text.trim() === 'Rujukan');
  assert.ok(rujukan.querySelector('a[href="/contoh-a/glosarium/"]'));
});

test('project kosong: Belum ada materi', () => {
  assert.match(page('contoh-kosong/index.html').text, /Belum ada materi/);
});

test('materi html: iframe, kembali, layar penuh, chat', () => {
  const root = page('contoh-a/lampu/index.html');
  assert.equal(root.querySelector('iframe').getAttribute('src'), '/materi/contoh-a/lampu.html');
  assert.equal(root.querySelector('iframe').getAttribute('sandbox'), undefined);
  const links = root.querySelectorAll('a');
  assert.ok(links.some((a) => a.getAttribute('href') === '/contoh-a/' && a.text.includes('← ')));
  assert.ok(links.some((a) => a.getAttribute('href') === '/materi/contoh-a/lampu.html' && a.text.includes('Buka layar penuh')));
  assert.ok(links.some((a) => a.getAttribute('href') === 'https://claude.ai/chat/contoh' && a.text.includes('Lihat chat asli')));
  const noChat = page('contoh-a/resistor/index.html');
  assert.ok(!noChat.text.includes('Lihat chat asli'));
});

test('dokumen: markdown dirender, tanpa iframe', () => {
  const root = page('contoh-a/glosarium/index.html');
  assert.ok(root.querySelector('h2')?.text.includes('Istilah'));
  assert.equal(root.querySelector('iframe'), null);
});

test('nama file sama di dua project -> dua halaman dan file berbeda', () => {
  assert.ok(existsSync('dist/contoh-a/lampu/index.html'));
  assert.ok(existsSync('dist/contoh-b/lampu/index.html'));
  assert.notEqual(readFileSync('dist/materi/contoh-a/lampu.html', 'utf8'), readFileSync('dist/materi/contoh-b/lampu.html', 'utf8'));
  assert.equal(page('contoh-b/lampu/index.html').querySelector('iframe').getAttribute('src'), '/materi/contoh-b/lampu.html');
});

test('html materi byte-identik', () => {
  for (const f of ['contoh-a/lampu.html', 'contoh-a/resistor.html', 'contoh-b/lampu.html']) {
    assert.ok(readFileSync(`dist/materi/${f}`).equals(readFileSync(`public/materi/${f}`)), f);
  }
});

test('judul fase: bernama "Fase N: nama", tanpa nama persis "Fase N"', () => {
  const headings = page('contoh-a/index.html').querySelectorAll('h2').map((h) => h.text.trim());
  assert.ok(headings.includes('Fase 0: Dasar'));
  assert.ok(headings.includes('Fase 3'));
  assert.ok(!headings.some((t) => t.includes('Fase 3: Fase 3')));
});
