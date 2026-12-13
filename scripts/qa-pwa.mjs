import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const port = 4179;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
  cwd: path.join(root, 'frontend'),
  stdio: 'ignore',
  windowsHide: true,
});
let browser;

try {
  let ready = false;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try { ready = (await fetch(`http://127.0.0.1:${port}/manifest.json`)).ok; } catch {}
    if (ready) break;
    await delay(300);
  }
  if (!ready) throw new Error('Preview server did not become ready');

  browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  const manifest = await (await fetch(`http://127.0.0.1:${port}/manifest.json`)).json();
  if (manifest.display !== 'standalone' || manifest.scope !== '/' || manifest.icons.length < 3) throw new Error('PWA manifest is incomplete');
  for (const icon of manifest.icons.filter((item) => item.type === 'image/png')) {
    const response = await fetch(new URL(icon.src, `http://127.0.0.1:${port}`));
    if (!response.ok || response.headers.get('content-type') !== 'image/png') throw new Error(`PWA icon unavailable: ${icon.src}`);
    const png = Buffer.from(await response.arrayBuffer());
    const expected = Number.parseInt(icon.sizes.split('x')[0], 10);
    if (png.readUInt32BE(16) !== expected || png.readUInt32BE(20) !== expected) throw new Error(`PWA icon dimensions do not match manifest: ${icon.src}`);
  }

  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
  await page.waitForFunction(async () => Boolean((await navigator.serviceWorker?.getRegistration())?.active));
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration?.active) throw new Error('Service worker is not active');
    await registration.active.postMessage({ type: 'qa-ready' });
  });
  await page.waitForTimeout(700);
  const registration = await page.evaluate(() => navigator.serviceWorker.getRegistration().then((item) => ({ scope: item?.scope, active: Boolean(item?.active) })));
  if (!registration.active || !registration.scope?.endsWith('/')) throw new Error('Service worker registration failed');
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

  await page.evaluate(() => {
    const promptEvent = new Event('beforeinstallprompt', { cancelable: true });
    Object.defineProperties(promptEvent, {
      prompt: { value: async () => {} },
      userChoice: { value: Promise.resolve({ outcome: 'accepted', platform: 'web' }) },
    });
    window.dispatchEvent(promptEvent);
  });
  const installButton = page.getByRole('button', { name: 'Cài ứng dụng PeopleInsight' });
  await installButton.waitFor({ state: 'visible', timeout: 5000 });
  await installButton.click();
  await installButton.waitFor({ state: 'detached' });

  await context.setOffline(true);
  await page.goto(`http://127.0.0.1:${port}/careers`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(document.querySelector('h1')?.textContent?.trim().length), undefined, { timeout: 8000 }).catch(async () => {
    const diagnostic = await page.evaluate(async () => ({
      caches: await caches.keys(),
      keys: await Promise.all((await caches.keys()).map(async (name) => [name, (await (await caches.open(name)).keys()).map((item) => new URL(item.url).pathname)])),
      controller: Boolean(navigator.serviceWorker.controller),
    }));
    throw new Error(`Offline shell did not render h1. url=${page.url()} body=${(await page.locator('body').innerText()).slice(0, 400)} html=${(await page.content()).slice(0, 300)} errors=${errors.join('|')} diag=${JSON.stringify(diagnostic)}`);
  });
  const cachedApiPaths = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (name) => (await (await caches.open(name)).keys()).map((request) => new URL(request.url).pathname)))).flat().filter((pathname) => pathname.startsWith('/api/')));
  if (cachedApiPaths.length) throw new Error(`API responses must not be cached: ${cachedApiPaths.join(', ')}`);
  await context.setOffline(false);
  if (errors.length) throw new Error(`Browser runtime errors: ${errors.join('; ')}`);

  const iosContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  });
  const iosPage = await iosContext.newPage();
  await iosPage.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
  const iosInstall = iosPage.getByRole('button', { name: 'Cách cài PeopleInsight lên màn hình chính' });
  await iosInstall.waitFor({ state: 'visible' });
  await iosInstall.click();
  await iosPage.getByRole('status').getByText(/Safari/).waitFor({ state: 'visible' });
  const hasHorizontalOverflow = await iosPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  if (hasHorizontalOverflow) throw new Error('iOS install guidance overflows the 390px viewport');
  await iosContext.close();
  console.log('PWA QA PASS: manifest/icons, service worker, install prompt, offline SPA shell, no runtime errors');
} finally {
  await browser?.close();
  server.kill();
}
