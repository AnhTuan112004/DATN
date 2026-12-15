import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previewUrl = 'http://127.0.0.1:4174';
const outputDir = path.join(root, '.taste-skill', 'career-hero-qa');
fs.mkdirSync(outputDir, { recursive: true });
const preview = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', '4174', '--strictPort'], {
  cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true,
});
const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox', '--disable-gpu'] });

try {
  let ready = false;
  for (let attempt = 0; attempt < 75 && !ready; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview could not start on port 4174.');
    try { ready = (await fetch(previewUrl)).ok; } catch { await new Promise((resolve) => setTimeout(resolve, 200)); }
  }
  if (!ready) throw new Error('Timed out waiting for the production preview.');

  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    const page = await browser.newPage({ viewport });
    const runtimeErrors = [];
    page.on('pageerror', (error) => runtimeErrors.push(error.message));
    await page.route('**/api/**', async (route) => {
      const pathname = new URL(route.request().url()).pathname;
      const data = pathname.endsWith('/auth/refresh')
        ? { accessToken: 'career-hero-qa-token' }
        : pathname.endsWith('/auth/me')
          ? { _id: 'qa', employeeCode: 'QA', fullName: 'Visual QA', email: 'qa@example.test', role: 'CEO', companyId: 'qa', isActive: true }
          : pathname.endsWith('/recruitment/public/content')
            ? null
          : [];
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data }) });
    });
    await page.goto(`${previewUrl}/careers`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { level: 1 }).waitFor({ state: 'visible' });
    const scene = page.locator('.career-hero-scene');
    await scene.waitFor({ state: 'visible', timeout: 10000 }).catch(async () => {
      console.error(`Careers route rendered ${page.url()}: ${(await page.locator('body').innerText()).slice(0, 500)}`);
      throw new Error('Hero scene did not render.');
    });
    const planet = scene.locator('.ai-planet');
    await planet.waitFor({ state: 'visible' });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    if (await planet.evaluate(el => el.getAnimations({ subtree: true }).length)) {
      throw new Error('Planet should be static with reduced motion.');
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.waitForFunction(() => document.querySelector('.ai-planet__orbit i')
      .getAnimations().some(animation => animation.playState === 'running'));
    await scene.locator('img').evaluate(image => image.decode());
    const bounds = await scene.boundingBox();
    if (!bounds) throw new Error(`Hero scene missing at ${viewport.width}px`);
    const layout = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth, scene: !!document.querySelector('.career-hero-scene__depth'), cta: !!document.querySelector('#top a[href="#jobs"]') }));
    if (layout.document > viewport.width || !layout.scene || !layout.cta) throw new Error(`Hero layout failed: ${JSON.stringify(layout)}`);

    if (viewport.width >= 768) {
      await page.mouse.move(bounds.x + bounds.width * 0.9, bounds.y + bounds.height * 0.2);
      const tilt = await scene.evaluate((element) => element.style.getPropertyValue('--hero-tilt-x'));
      if (!tilt || tilt === '0deg') throw new Error('Mouse interaction did not update the hero parallax.');
      const initialScrollLight = await scene.evaluate((element) => element.style.getPropertyValue('--hero-scroll-light'));
      await page.evaluate(() => window.scrollTo({top: 160, behavior: 'instant'}));
      await page.waitForTimeout(80);
      const scrolledLight = await scene.evaluate((element) => element.style.getPropertyValue('--hero-scroll-light'));
      if (!scrolledLight || scrolledLight === initialScrollLight) throw new Error('Scrolling did not update the hero light.');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const reduced = await page.locator('.career-hero-scene__depth').evaluate((element) => getComputedStyle(element).transform);
      if (reduced !== 'none') throw new Error(`Reduced-motion fallback is not static: ${reduced}`);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
    }
    await page.evaluate(() => window.scrollTo({top: 0, behavior: 'instant'}));
    await page.mouse.move(0, 0);
    await page.locator('#top > section').first().screenshot({ path: path.join(outputDir, `careers-${viewport.width}.png`) });
    if (runtimeErrors.length) throw new Error(`Runtime errors: ${runtimeErrors.join('; ')}`);
    console.log(`${viewport.width}px: no overflow, hero/CTA rendered, no runtime errors${viewport.width >= 768 ? ', tilt and reduced-motion verified' : ', touch layout verified'}`);
    await page.locator('.career-intro a[href="#jobs"]').click();
    await page.waitForFunction(() => {
      const top = document.querySelector('#jobs').getBoundingClientRect().top;
      return top >= document.querySelector('header').offsetHeight && top < 120;
    }, null, { timeout: 6000 });
    await page.close();
  }
} finally {
  await browser.close();
  preview.kill();
}
