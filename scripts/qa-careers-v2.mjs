// Local development site + API. Never send real alerts from QA.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(40000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const preview = await browser.newPage();
  await preview.setContent('<h1>Product engineer</h1><p>Experience working with React, Node.js, TypeScript, SQL, Python and Figma on product design projects.</p>');
  const buffer = await preview.pdf();
  await preview.close();
  let registered = false;
  await page.route('**/api/recruitment/public/alerts', async route => {
    registered = route.request().postDataJSON().keyword === 'React';
    await route.fulfill({ json: { success: true } });
  });
  await page.goto('http://localhost:5173/careers', { waitUntil: 'domcontentloaded' });
  await page.locator('.career-mascot').waitFor();
  await page.waitForFunction(() => document.querySelector('.career-hero-scene img')?.naturalWidth && document.querySelector('#office-map a[href*="google.com/maps/search/"]'));
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 850 });
    await page.waitForTimeout(350);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    await page.screenshot({ path: 'output/careers-v2-' + width + '.png' });
  }
  await page.locator('.career-hero-scene').getByText('Video', { exact: true }).click();
  await page.locator('.career-hero-scene video').waitFor();
  await page.locator('.career-hero-scene').getByText('Ảnh', { exact: true }).click();
  await page.locator('.career-mascot').click();
  await page.locator('#career-assistant-input').waitFor();
  await page.keyboard.press('Escape');
  const search = page.getByRole('searchbox', { name: 'Tìm nhanh việc làm' });
  await search.fill('a');
  await page.locator('form[role=search] a[href^="/careers/"]').first().waitFor();
  await search.press('Enter');
  await page.waitForFunction(() => Math.abs(document.querySelector('#jobs').getBoundingClientRect().top - 96) < 5);
  await page.locator('#jobs').getByText('Xem chi tiết vị trí', { exact: false }).first().click();
  const panel = page.locator('.job-drawer');
  await panel.getByText('Mã QR của vị trí này').click();
  await panel.locator('img').evaluate(img => img.decode());
  await panel.getByText('Ứng tuyển ngay').click();
  await page.locator('#application-title').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#career-match summary').click();
  const response = page.waitForResponse('**/public/career-match');
  await page.locator('#career-match input').setInputFiles({ name: 'sample.pdf', mimeType: 'application/pdf', buffer });
  const result = await response;
  assert.equal(result.status(), 200);
  const matches = (await result.json()).data;
  assert.ok(matches.length > 0);
  await page.locator('#career-match article').first().waitFor();
  assert.equal(await page.locator('#career-match article').count(), matches.length);
  await page.locator('#career-match aside').getByText('CV Coach').waitFor();
  await page.locator('#job-alert input[type=email]').fill('qa@example.invalid');
  await page.locator('#job-alert input[name=keyword]').fill('React');
  await page.locator('#job-alert button').click();
  await page.locator('#job-alert [role=status]').getByText(/15 phút/).waitFor();
  assert.ok(registered);
  await page.getByRole('button', { name: '12:00', exact: true }).click();
  await page.locator('.career-photo[src*=lunch]').evaluate(img => img.decode());
  assert.equal(await page.locator('#office-map a[href*="google.com/maps/search/"]').count(), 4);
  await page.locator('video').first().evaluate(async video => { video.muted = true; await video.play(); video.pause(); });
  assert.deepEqual(errors, []);
  console.log('Careers V2 passed, including real PDF comparison against', matches.length, 'jobs and simulated email registration.');
} finally { await browser.close(); }
