import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 4185;
const url = `http://127.0.0.1:${port}`;
const preview = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
  cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true,
});
let browser;

try {
  let ready = false;
  for (let attempt = 0; attempt < 60 && !ready; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview could not start.');
    try { ready = (await fetch(url)).ok; } catch { await new Promise((resolve) => setTimeout(resolve, 250)); }
  }
  if (!ready) throw new Error('Timed out waiting for the production preview.');

  browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--no-sandbox', '--disable-gpu'] });
  const errors = [];
  for (const viewport of [{ width: 360, height: 800 }, { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    const page = await browser.newPage({ viewport });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/socket.io/**', (route) => route.abort());
    await page.route('**/api/**', async (route) => {
      const pathname = new URL(route.request().url()).pathname;
      if (pathname.includes('/auth/')) {
        return route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ success: false, error: 'Unauthorized' }) });
      }
      const data = pathname.endsWith('/recruitment/public/jobs') || pathname.endsWith('/recruitment/public/locations')
        ? { success: true, data: [] }
        : pathname.endsWith('/recruitment/public/content')
          ? { success: true, data: { companyName: 'QA concept', hero: {}, departmentHighlights: [], officeTour: [], mediaGallery: [], products: [], newsArticles: [] } }
          : { success: true, data: [] };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(data) });
    });
    await page.goto(`${url}/careers`, { waitUntil: 'domcontentloaded' });
    const world = page.locator('[data-ui="office-world"]');
    await world.waitFor({ state: 'visible', timeout: 15000 });
    if (await world.getByRole('button').count() !== 6) throw new Error(`Office concept should have six zones at ${viewport.width}px.`);
    const aiLab = world.getByRole('button', { name: 'AI Lab' });
    await aiLab.click();
    if (await aiLab.getAttribute('aria-pressed') !== 'true' || !await world.getByRole('status').getByText(/không khẳng định doanh nghiệp có phòng lab riêng/).isVisible()) throw new Error(`Selecting an office concept did not update its description at ${viewport.width}px.`);
    await world.getByRole('button', { name: 'Meeting Room' }).focus();
    await page.keyboard.press('Enter');
    if (await world.getByRole('button', { name: 'Meeting Room' }).getAttribute('aria-pressed') !== 'true') throw new Error(`Office zones are not keyboard selectable at ${viewport.width}px.`);
    const layout = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
    if (layout.document > viewport.width) throw new Error(`Office concept overflows at ${viewport.width}px: ${JSON.stringify(layout)}`);
    console.log(`${viewport.width}px office-world QA PASS: six selectable zones, descriptions, keyboard operation, no horizontal overflow.`);
    await page.close();
  }
  if (errors.length) throw new Error(`Browser runtime errors: ${errors.join('; ')}`);
} finally {
  await browser?.close();
  preview.kill();
}
