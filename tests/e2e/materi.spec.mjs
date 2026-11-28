import { test, expect } from '@playwright/test';

const MATERI = [
  { page: '/elektronika/fase-0/hukum-ohm-minggu-1/', raw: '/materi/elektronika/fase-0/hukum-ohm-minggu-1.html' },
  { page: '/devops/fase-0/linux-jaringan-git/', raw: '/materi/devops/fase-0/linux-jaringan-git.html' },
];

// body memakai overflow-x: clip, jadi documentElement tidak lagi melaporkan overflow:
// ukur elemen penampung langsung.
async function overflowing(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('.band, .wrap, header.bar')]
      .filter((el) => el.scrollWidth > el.clientWidth)
      .map((el) => `${el.tagName}.${el.className}`));
}

// Kegagalan jaringan (mis. Google Fonts diblokir) bukan kegagalan; hanya pageerror.
function trackErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  return errors;
}

async function pokeFirstInput(frame) {
  const input = frame.locator('input:not([type=hidden]):not([type=file])').first();
  if (!(await input.count())) return false;
  const type = (await input.getAttribute('type')) || 'text';
  if (type === 'range') {
    await input.evaluate((el) => {
      const mid = String((Number(el.min || 0) + Number(el.max || 100)) / 2);
      el.value = mid;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
  } else if (type === 'checkbox' || type === 'radio') {
    await input.evaluate((el) => el.click());
  } else if (type === 'number') {
    await input.fill('7');
  } else {
    await input.fill('uji');
  }
  return true;
}

for (const m of MATERI) {
  test(`halaman materi ${m.page}: iframe memuat h1, kontrol berubah tanpa error`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto(m.page);
    const frame = page.frameLocator('iframe');
    await expect(frame.locator('h1').first()).toBeAttached({ timeout: 15000 });
    const poked = await pokeFirstInput(frame);
    console.log(`${m.page}: input ditemukan = ${poked}`);
    await page.waitForTimeout(300);
    expect(errors).toEqual([]);
  });

  test(`layar penuh ${m.raw}: h1 ada, kontrol berubah tanpa error`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto(m.raw);
    await expect(page.locator('h1').first()).toBeAttached();
    await pokeFirstInput(page.mainFrame());
    await page.waitForTimeout(300);
    expect(errors).toEqual([]);
  });

  test(`bilah atas ${m.page} di 375x812 tanpa scroll horizontal`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(m.page);
    const w = await page.locator('header.bar').evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }));
    expect(w.sw).toBeLessThanOrEqual(w.cw);
    expect(await overflowing(page)).toEqual([]);
  });
}

// ---- Mode pemilik ----
const LINUX = '/devops/fase-0/linux-jaringan-git/';

test('pengunjung: tanpa kontrol pemilik, tanpa tulis localStorage', async ({ page }) => {
  const errors = trackErrors(page);
  for (const url of ['/', '/devops/', LINUX]) {
    await page.goto(url);
    await expect(page.locator('h1, header.bar').first()).toBeAttached();
    expect(await page.locator('[data-owner]:visible').count()).toBe(0);
  }
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  expect(errors).toEqual([]);
});

test('pemilik: tandai selesai → lanjutkan belajar & progres beranda', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/?mode=saya');
  await expect(page.getByText('Lanjutkan belajar')).toBeHidden();
  await page.goto(LINUX);
  const btn = page.getByRole('button', { name: 'Tandai selesai' });
  await expect(btn).toBeVisible();
  await btn.click();
  const done = page.getByRole('button', { name: 'Selesai ✓' });
  await expect(done).toBeVisible();
  await expect(done).not.toHaveAttribute('aria-pressed', /.*/);
  await page.goto('/');
  const card = page.locator('[data-lanjut]');
  await expect(card).toBeVisible();
  await expect(card).toContainText('Lanjutkan belajar');
  await expect(card).toContainText('Linux');
  await expect(card).toHaveAttribute('href', LINUX);
  await expect(page.locator('[data-project-id="devops"] .prog')).toContainText('1/2');
  await expect(page.locator('[data-project-id="elektronika"] .prog')).toContainText('0/1');
  // halaman project: kotak centang, bar fase, titik timeline
  await page.goto('/devops/');
  await expect(page.locator('#fase-0 .prog')).toContainText('1/1');
  await expect(page.locator('ol.roadmap li[data-fase="0"]')).toHaveClass(/done/);
  await expect(page.locator('li[data-materi-id="devops/fase-0/linux-jaringan-git"] input[type=checkbox]')).toBeChecked();
  await page.locator('li[data-materi-id="devops/fase-0/linux-jaringan-git"] input[type=checkbox]').uncheck();
  await expect(page.locator('#fase-0 .prog')).toContainText('0/1');
  await expect(page.locator('ol.roadmap li[data-fase="0"]')).not.toHaveClass(/done/);
  // hasil cari juga punya kotak centang
  await page.goto('/');
  await page.fill('#q', 'linux');
  const cb = page.locator('#search-results li[data-materi-id] input[type=checkbox]').first();
  await expect(cb).toBeVisible();
  await cb.check();
  await expect(page.locator('[data-project-id="devops"] .prog', { hasText: '1/2' })).toBeAttached();
  expect(errors).toEqual([]);
});

test('?mode=pembaca menonaktifkan mode pemilik', async ({ page }) => {
  await page.goto('/?mode=saya');
  await page.goto('/?mode=pembaca');
  expect(await page.evaluate(() => localStorage.getItem('cb:owner'))).toBeNull();
  await page.goto('/devops/');
  expect(await page.locator('[data-owner]:visible').count()).toBe(0);
});

test('cb:done rusak: halaman tetap jalan tanpa pageerror', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/?mode=saya');
  await page.evaluate(() => { localStorage.setItem('cb:done', '{rusak'); localStorage.setItem('cb:last', '{rusak'); });
  for (const url of ['/', '/devops/', LINUX]) {
    await page.goto(url);
    await page.waitForTimeout(200);
  }
  await page.evaluate(() => localStorage.setItem('cb:last', '{rusak'));
  await page.goto('/');
  await expect(page.locator('[data-project-id="devops"] .prog')).toContainText('0/2');
  await expect(page.locator('[data-lanjut]')).toBeHidden();
  expect(errors).toEqual([]);
});

for (const url of ['/devops/', '/elektronika/', '/']) {
  test(`halaman ${url} di 375px (mode pemilik) tanpa scroll horizontal`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/?mode=saya');
    await page.goto(LINUX);
    await page.getByRole('button', { name: 'Tandai selesai' }).click();
    await page.goto(url);
    expect(await overflowing(page)).toEqual([]);
  });
}

test('bilah atas materi 375px mode pemilik tanpa scroll horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/?mode=saya');
  await page.goto(LINUX);
  await expect(page.getByRole('button', { name: /Tandai selesai|Selesai/ })).toBeVisible();
  const w = await page.locator('header.bar').evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }));
  expect(w.sw).toBeLessThanOrEqual(w.cw);
  expect(await overflowing(page)).toEqual([]);
});

test('bilah atas materi 375px dengan link chat + layar penuh + tombol pemilik tidak overflow', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/?mode=saya');
  await page.goto(LINUX);
  await expect(page.getByRole('button', { name: /Tandai selesai|Selesai/ })).toBeVisible();
  // Uji deterministik: suntikkan link chat dengan struktur yang sama seperti markup situs.
  await page.evaluate(() => {
    const nav = document.querySelector('header.bar nav');
    const a = document.createElement('a');
    a.href = 'https://example.com/chat';
    a.className = 'chat-link';
    a.setAttribute('aria-label', 'Lihat chat asli');
    a.innerHTML = '<span class="long">Lihat chat asli</span><span class="short" aria-hidden="true">Chat</span>';
    nav.prepend(a);
  });
  const w = await page.locator('header.bar').evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }));
  expect(w.sw).toBeLessThanOrEqual(w.cw);
  expect(await overflowing(page)).toEqual([]);
});
