import { test, expect } from '@playwright/test';

const MATERI = [
  { page: '/elektronika/fase-0/hukum-ohm-minggu-1/', raw: '/materi/elektronika/fase-0/hukum-ohm-minggu-1.html' },
  { page: '/devops/fase-0/linux-jaringan-git/', raw: '/materi/devops/fase-0/linux-jaringan-git.html' },
];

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
    const doc = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(doc).toBe(true);
  });
}
