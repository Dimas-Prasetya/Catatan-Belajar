import { applyModeParam, getDone, getLast, isOwner, progress, setDone, setLast, type Store } from '../lib/progress';

let store: Store | null = null;
try {
  store = window.localStorage;
} catch {
  store = null;
}

const noop: Store = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const s: Store = store ?? noop;

function refresh() {
  if (!isOwner(s)) return;
  const done = getDone(s);

  for (const el of document.querySelectorAll<HTMLElement>('[data-owner]:not([data-lanjut])')) el.hidden = false;

  for (const cb of document.querySelectorAll<HTMLInputElement>('input[data-done-id]')) {
    cb.checked = done.has(cb.dataset.doneId ?? '');
  }
  for (const btn of document.querySelectorAll<HTMLButtonElement>('button[data-done-toggle]')) {
    const on = done.has(btn.dataset.doneId ?? '');
    btn.setAttribute('aria-pressed', String(on));
    btn.textContent = on ? 'Selesai ✓' : 'Tandai selesai';
  }
  for (const bar of document.querySelectorAll<HTMLElement>('[data-prog-ids]')) {
    const ids = (bar.dataset.progIds ?? '').split(',').filter(Boolean);
    const p = progress(ids, done);
    const track = bar.querySelector<HTMLElement>('[role="progressbar"]');
    const fill = bar.querySelector<HTMLElement>('.fill');
    const txt = bar.querySelector<HTMLElement>('.txt');
    track?.setAttribute('aria-valuenow', String(p.persen));
    track?.setAttribute('aria-valuetext', `${p.selesai} dari ${p.total} selesai`);
    if (fill) fill.style.width = `${p.persen}%`;
    if (txt) txt.textContent = `${p.selesai}/${p.total}`;
  }
  for (const li of document.querySelectorAll<HTMLElement>('ol.roadmap li[data-fase]')) {
    const ids = [...document.querySelectorAll<HTMLElement>(`#fase-${li.dataset.fase} [data-materi-id]`)].map((e) => e.dataset.materiId ?? '');
    const p = progress(ids, done);
    li.classList.toggle('done', p.total > 0 && p.selesai === p.total);
  }

  const card = document.querySelector<HTMLAnchorElement>('[data-lanjut]');
  if (card) {
    const last = getLast(s);
    if (last && last.url.startsWith('/') && !last.url.startsWith('//')) {
      card.href = last.url;
      const j = card.querySelector('.lj');
      const p = card.querySelector('.lp');
      if (j) j.textContent = last.judul;
      if (p) p.textContent = last.project;
      card.hidden = false;
    } else {
      card.hidden = true;
    }
  }
}

function init() {
  applyModeParam(window.location.search, s);
  if (!isOwner(s)) return;

  const page = document.querySelector<HTMLElement>('[data-materi-page]');
  if (page?.dataset.materiId && page.dataset.url) {
    setLast(s, {
      id: page.dataset.materiId,
      judul: page.dataset.judul ?? '',
      project: page.dataset.project ?? '',
      url: page.dataset.url,
      at: Date.now(),
    });
  }

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t instanceof HTMLInputElement && t.dataset.doneId) {
      setDone(s, t.dataset.doneId, t.checked);
      refresh();
    }
  });
  document.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target.closest<HTMLButtonElement>('button[data-done-toggle]') : null;
    if (t?.dataset.doneId) {
      setDone(s, t.dataset.doneId, t.getAttribute('aria-pressed') !== 'true');
      refresh();
    }
  });

  // Hasil cari dirender ulang di sisi klien: sambungkan kotak centang baru.
  const results = document.getElementById('search-results');
  if (results) new MutationObserver(refresh).observe(results, { childList: true });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) refresh();
  });
  window.addEventListener('storage', refresh);
  refresh();
}

try {
  init();
} catch {
  /* jangan pernah merusak halaman */
}
