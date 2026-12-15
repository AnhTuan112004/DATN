// Run against the local Vite dev server to exercise React StrictMode.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const width of [375, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } });
    let refreshes = 0;
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/api/auth/refresh', route => {
      refreshes++;
      return route.fulfill({ status: 401, json: { success: false } });
    });
    // Simulate a lazy route using a different Vite revision of the provider.
    if (width === 375) {
      await page.route('**/src/pages/LandingPage.tsx*', async route => {
        const response = await route.fetch();
        const body = (await response.text()).replace(
          /\/src\/context\/AuthContext\.tsx(\?[^"']*)?/,
          '/src/context/AuthContext.tsx?qa=reload'
        );
        await route.fulfill({ response, body });
      });
    }
    await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });
    await page.locator('header a[href="#top"]').waitFor();
    if (width === 375) {
      assert.ok(await page.evaluate(() => performance.getEntriesByType('resource')
        .some(entry => entry.name.includes('AuthContext.tsx?qa=reload'))));
    }
    assert.equal(refreshes, 1);
    assert.deepEqual(errors, []);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    console.log('Session restore passed at', width);
    await page.close();
  }
} finally {
  await browser.close();
}
