import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
await mkdir('output', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ baseURL: 'http://localhost:5173', reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const map = await page.request.get('/sitemap.xml');
  assert.equal(map.status(), 200);
  const sitemap = await map.text();
  assert.ok(!sitemap.includes('/project'));
  const job = sitemap.match(/<loc>[^<]+(\/careers\/[^<]+)<\/loc>/)?.[1];
  assert.ok(job, 'Expected a published job in sitemap');
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const check = async () => {
      await page.evaluate(() => document.fonts.ready);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), page.url() + ' overflow ' + width);
    };
    await page.goto('/careers');
    await page.locator('footer').waitFor();
    assert.equal(await page.locator('a[href^="/project"]').count(),0);
    await check();
    await page.goto(job);
    await page.locator('#practice summary').click();
    await page.locator('#practice textarea').fill('Tôi xây dựng bộ kiểm thử và giảm thời gian xử lý 25%.');
    await page.locator('#practice').getByRole('button', { name: /Nhận góp ý|Get feedback/ }).click();
    await page.locator('#practice [role=status]').filter({hasText: /.+/}).first().waitFor();
    assert.equal(await page.locator('script[type="application/ld+json"]').evaluateAll(tags => tags.some(tag => JSON.parse(tag.textContent)['@type'] === 'JobPosting')), true);
    await check();
    console.log('Careers and job passed', width);
  }
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
