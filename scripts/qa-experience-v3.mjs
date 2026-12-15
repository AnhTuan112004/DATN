import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://localhost:5173/login', { waitUntil: 'domcontentloaded' });
  await page.locator('#login-email').waitFor();
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(550);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    await page.screenshot({ path: 'output/login-v3-' + width + '.png' });
    for (const field of ['email', 'password']) {
      await page.locator('#login-' + field).focus();
      assert.equal(await page.locator('.ai-planet--login').getAttribute('data-peopleai-state'), field);
    }
  }
  await page.locator('#login-email').fill('qa@example.invalid');
  assert.equal(await page.getByRole('button',{name:/QR|Passkey|^(EN|VI)$/i}).count(),0);
  await page.getByRole('button',{name:'Đăng nhập',exact:true}).waitFor();
  await page.goto('http://localhost:5173/login#reset=' + 'a'.repeat(64) + '&email=qa%40example.invalid');
  await page.reload();
  await page.getByRole('dialog').waitFor();
  assert.equal(await page.getByRole('dialog').locator('input[type=password]').count(), 2);
  assert.ok(!page.url().includes('#reset'));
  await page.goto('http://localhost:5173/careers');
  await page.getByText('Đọc toàn màn hình', { exact: false }).click();
  const story = page.locator('dialog[open]');
  await story.waitFor();
  await page.keyboard.press('ArrowRight');
  await story.locator('img').evaluate(img => img.decode());
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('button',{name:/^(EN|VI)$/}).count(),0);
  assert.deepEqual(errors, []);
  console.log('UI checks passed: login layout, focus, password-only entry, recovery link, fullscreen story and Vietnamese header.');
} finally { await browser.close(); }
