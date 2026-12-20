import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 });
  await page.route('**/api/recruitment/public/portal/applications', route => route.fulfill({
    status: 401, contentType: 'application/json', body: JSON.stringify({ success: false, message: 'Unauthenticated' }),
  }));
  page.on('pageerror', e => process.stderr.write(`pageerror: ${e.message}\n`));
  page.on('requestfailed', r => process.stderr.write(`requestfailed: ${r.url()} ${r.failure()?.errorText}\n`));
  await page.goto('http://127.0.0.1:5173/candidate-portal', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: 'tmp/candidate-portal-current.png', fullPage: false });
  process.stdout.write((await page.locator('body').innerText()).slice(0, 1000));
} finally { await browser.close(); }
