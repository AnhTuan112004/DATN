import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicRoot = path.join(root, 'frontend/public/images/px18');
const previewUrl = 'http://127.0.0.1:4176';
const screenshotDir = path.join(root, '.taste-skill', 'px18-assets-qa');
fs.mkdirSync(screenshotDir, { recursive: true });

const icons = JSON.parse(fs.readFileSync(path.join(root, 'frontend/src/data/px18-business-icons.json'), 'utf8'));
const animations = JSON.parse(fs.readFileSync(path.join(root, 'frontend/src/data/px18-lottie-assets.json'), 'utf8'));
const iconFiles = fs.readdirSync(path.join(publicRoot, 'business-icons')).filter((file) => file.endsWith('.svg'));
const logoFiles = fs.readdirSync(path.join(publicRoot, 'brand-logos')).filter((file) => file.endsWith('.svg'));
const lottieFiles = fs.readdirSync(path.join(publicRoot, 'lottie')).filter((file) => file.endsWith('.json'));
const expectedCount = 64 + 24 + 20 + 15 + 8 + 12 + 6 + 10 + 16;
if (icons.length !== 64 || iconFiles.length !== 64 || new Set(icons.map((item) => item.id)).size !== 64) throw new Error(`Business icon catalog/file count mismatch: ${icons.length}/${iconFiles.length}.`);
if (logoFiles.length !== 6) throw new Error(`Expected six brand logo variants; found ${logoFiles.length}.`);
if (animations.length !== 16 || lottieFiles.length !== 16 || new Set(animations.map((item) => item.id)).size !== 16) throw new Error(`Lottie manifest/file count mismatch: ${animations.length}/${lottieFiles.length}.`);
for (const asset of animations) {
  const filename = path.join(publicRoot, 'lottie', `${asset.id}.json`);
  const animation = JSON.parse(fs.readFileSync(filename, 'utf8'));
  if (animation.w !== 160 || animation.h !== 160 || animation.fr !== 30 || animation.op <= animation.ip || animation.layers.length === 0) throw new Error(`Invalid Lottie composition: ${asset.id}.`);
  if (fs.statSync(filename).size > 20000) throw new Error(`Lottie asset exceeds 20 KB: ${asset.id}.`);
}
if (expectedCount !== 175) throw new Error(`PX18 category totals no longer match the 175-item target: ${expectedCount}.`);
console.log(`PX18 source inventory: ${icons.length}/64 SVG business icons, ${logoFiles.length}/6 logo variants, ${animations.length}/16 valid Lottie JSON; target arithmetic ${expectedCount}/175.`);

const preview = spawn(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'preview', '--host', '127.0.0.1', '--port', '4176', '--strictPort'], {
  cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true,
});
const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox', '--disable-gpu'] });
const apiRoute = async (route) => {
  const pathname = new URL(route.request().url()).pathname;
  const data = pathname.endsWith('/auth/refresh')
    ? { accessToken: 'px18-visual-qa-token' }
    : pathname.endsWith('/auth/me')
      ? { _id: 'px18-qa', employeeCode: 'QA', fullName: 'PX18 QA', email: 'qa@example.test', role: 'CEO', companyId: 'px18-qa', isActive: true }
      : [];
  await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data }) });
};

try {
  let ready = false;
  for (let attempt = 0; attempt < 75 && !ready; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview failed to start on port 4176.');
    try { ready = (await fetch(previewUrl)).ok; } catch { await new Promise((resolve) => setTimeout(resolve, 200)); }
  }
  if (!ready) throw new Error('Timed out waiting for the production preview.');

  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'no-preference' });
  const runtimeErrors = [];
  page.on('pageerror', (error) => runtimeErrors.push(error.message));
  await page.route('**/api/**', apiRoute);
  await page.goto(`${previewUrl}/design-system`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Icon nghiệp vụ · 64 tài nguyên PX18' }).waitFor({ state: 'visible', timeout: 15000 });

  const iconSection = page.locator('[aria-labelledby="assets-title"]');
  await iconSection.scrollIntoViewIfNeeded();
  await iconSection.locator('img').evaluateAll((images) => images.forEach((image) => { image.loading = 'eager'; }));
  await page.waitForFunction(() => {
    const images = [...document.querySelectorAll('[aria-labelledby="assets-title"] img')];
    return images.length === 64 && images.every((image) => image.complete && image.naturalWidth > 0);
  }, undefined, { timeout: 15000 });

  const logoSection = page.locator('[aria-labelledby="px18-brand-logo-title"]');
  await logoSection.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => {
    const images = [...document.querySelectorAll('[aria-labelledby="px18-brand-logo-title"] img')];
    return images.length === 6 && images.every((image) => image.complete && image.naturalWidth > 0);
  }, undefined, { timeout: 10000 });

  const gallery = page.locator('[data-ui="px18-lottie-library"]');
  await gallery.scrollIntoViewIfNeeded();
  const previews = gallery.locator('[data-ui="lottie-preview"]');
  if (await previews.count() !== 16) throw new Error(`Expected 16 Lottie cards; found ${await previews.count()}.`);
  for (let index = 0; index < 16; index += 1) {
    const previewCard = previews.nth(index);
    await previewCard.scrollIntoViewIfNeeded();
    await previewCard.locator('[data-lottie-status="ready"]').waitFor({ state: 'attached', timeout: 12000 });
    if (await previewCard.locator('[data-lottie-status="ready"] svg').count() !== 1) throw new Error(`Lottie player did not render SVG for ${animations[index].id}.`);
  }
  const firstCard = previews.first();
  await firstCard.scrollIntoViewIfNeeded();
  await firstCard.getByRole('button', { name: 'Tạm dừng hoạt ảnh Logo reveal' }).click();
  if (!await firstCard.getByRole('button', { name: 'Phát hoạt ảnh Logo reveal' }).isVisible()) throw new Error('Lottie pause control did not update its accessible state.');
  await firstCard.getByRole('button', { name: 'Phát hoạt ảnh Logo reveal' }).click();
  if (!await firstCard.getByRole('button', { name: 'Tạm dừng hoạt ảnh Logo reveal' }).isVisible()) throw new Error('Lottie play control did not resume the animation.');
  if (page.viewportSize().width === 1440) await gallery.screenshot({ path: path.join(screenshotDir, 'lottie-library-desktop.png') });

  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: width < 500 ? 850 : 1000 });
    const layout = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, gallery: Math.ceil(document.querySelector('[data-ui="px18-lottie-library"]')?.getBoundingClientRect().width || 0) }));
    if (layout.document > width || layout.gallery > width) throw new Error(`PX18 gallery overflows at ${width}px: ${JSON.stringify(layout)}.`);
    console.log(`${width}px PX18 responsive layout: no horizontal overflow.`);
  }

  const reducedPage = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  reducedPage.on('pageerror', (error) => runtimeErrors.push(error.message));
  await reducedPage.route('**/api/**', apiRoute);
  await reducedPage.goto(`${previewUrl}/design-system`, { waitUntil: 'networkidle' });
  const reducedGallery = reducedPage.locator('[data-ui="px18-lottie-library"]');
  const reducedFirst = reducedGallery.locator('[data-ui="lottie-preview"]').first();
  await reducedFirst.scrollIntoViewIfNeeded();
  await reducedFirst.locator('[data-lottie-status="ready"]').waitFor({ state: 'attached', timeout: 12000 });
  if (!await reducedFirst.getByRole('button', { name: 'Phát hoạt ảnh Logo reveal' }).isVisible()) throw new Error('Reduced-motion preference did not keep Lottie paused by default.');
  await reducedFirst.getByRole('button', { name: 'Phát hoạt ảnh Logo reveal' }).click();
  if (!await reducedFirst.getByRole('button', { name: 'Tạm dừng hoạt ảnh Logo reveal' }).isVisible()) throw new Error('Explicit Lottie playback did not work when reduced motion is enabled.');

  if (runtimeErrors.length) throw new Error(`Runtime errors: ${runtimeErrors.join('; ')}`);
  console.log('PX18 production QA PASS: 64 SVGs, 6 logos, 16 Lottie compositions render; playback controls, reduced-motion opt-in, and responsive layout verified.');
} finally {
  await browser.close();
  preview.kill();
}
