import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previewUrl = 'http://127.0.0.1:4174';
const screenshotDir = path.join(root, '.taste-skill', 'art-pack-qa');
fs.mkdirSync(screenshotDir, { recursive: true });
const preview = spawn(process.execPath, [
  path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'),
  'preview', '--host', '127.0.0.1', '--port', '4174', '--strictPort',
], { cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true });
const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader'],
});

try {
  let ready = false;
  for (let attempt = 0; attempt < 75 && !ready; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview could not start on port 4174.');
    try {
      const response = await fetch(previewUrl);
      ready = response.ok;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  if (!ready) throw new Error('Timed out waiting for the production preview.');

  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    const page = await browser.newPage({ viewport });
    const runtimeErrors = [];
    page.on('pageerror', (error) => runtimeErrors.push(error.message));
    await page.route('**/api/**', async (route) => {
      const url = new URL(route.request().url());
      const body = url.pathname.endsWith('/auth/refresh')
        ? { success: true, data: { accessToken: 'visual-qa-token' } }
        : url.pathname.endsWith('/auth/me')
          ? { success: true, data: { _id: 'qa-user', employeeCode: 'QA', fullName: 'Visual QA', email: 'qa@example.test', role: 'CEO', companyId: 'qa-company', isActive: true } }
          : { success: true, data: [] };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    });
    await page.goto(`${previewUrl}/design-system`, { waitUntil: 'networkidle' });
    const section = page.getByRole('region', { name: /Danh mục sản xuất độc quyền/ });
    await section.waitFor({ state: 'visible', timeout: 15000 });
    const assetImages = page.locator('[aria-labelledby$="-pack-title"] img[src^="/images/art-v1-6/"]');
    await assetImages.evaluateAll((images) => images.forEach((image) => { image.loading = 'eager'; }));
    const referenceImages = page.locator('[aria-labelledby="reference-library-title"] img');
    await referenceImages.evaluateAll((images) => images.forEach((image) => { image.loading = 'eager'; }));
    await page.waitForFunction(() => {
      const images = [...document.querySelectorAll('[aria-labelledby="reference-library-title"] img')];
      return images.length === 76 && images.every((image) => image.complete && image.naturalWidth > 0 && image.alt.trim().length > 0);
    }, undefined, { timeout: 20000 });
    await page.waitForFunction(() => {
      const images = [...document.querySelectorAll('[aria-labelledby$="-pack-title"] img[src^="/images/art-v1-6/"]')];
      return images.length >= 116 && images.every((image) => image.complete && image.naturalWidth > 0 && image.alt.trim().length > 0);
    }, undefined, { timeout: 30000 }).catch(async (error) => {
      const status = await page.locator('[aria-labelledby$="-pack-title"] img[src^="/images/art-v1-6/"]').evaluateAll((images) => ({ count: images.length, failed: images.filter((image) => !image.complete || image.naturalWidth === 0 || !image.alt.trim()).map((image) => ({ src: image.currentSrc || image.src, complete: image.complete, width: image.naturalWidth, alt: image.alt })) }));
      throw new Error(`ART image load timeout: ${JSON.stringify(status)} (${error.message})`);
    });
    await assetImages.evaluateAll((images) => Promise.all(images.map((image) => image.decode().catch(() => undefined))));
    const evidence = await page.evaluate(() => {
      const target = document.querySelector('[aria-labelledby="exclusive-art-plan-title"]');
      const images = [...document.querySelectorAll('[aria-labelledby$="-pack-title"] img[src^="/images/art-v1-6/"]')];
      return {
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        cards: target?.querySelectorAll('article').length ?? 0,
        sectionWidth: Math.ceil(target?.getBoundingClientRect().width ?? 0),
        targetCount: target?.innerText.includes('15 nhóm · 186 mục tiêu') ?? false,
        artImages: images.length,
        teamConcepts: images.filter((image) => image.src.includes('/team-concepts/') && image.currentSrc.endsWith('.webp')).length,
        officeConcepts: images.filter((image) => image.src.includes('/office-concepts/') && image.currentSrc.endsWith('.webp')).length,
        culturePhotos: images.filter(image => image.src.includes('/culture-concepts/') && image.currentSrc.endsWith('.webp')).length,
        cultureScenes: images.filter((image) => image.src.includes('/culture-scenes/')).length,
        demoScreenshots: images.filter((image) => image.src.includes('/hrtech-demo/')).length,
        demoWebpImages: images.filter((image) => image.src.includes('/hrtech-demo/') && image.currentSrc.endsWith('.webp')).length,
        referenceImages: (() => { const refs = [...document.querySelectorAll('[aria-labelledby="reference-library-title"] img')]; return { total: refs.length, loaded: refs.filter((image) => image.complete && image.naturalWidth > 0).length, webp: refs.filter((image) => image.currentSrc.endsWith('.webp')).length }; })(),
        isometricScenes: images.filter((image) => image.src.includes('/business-illustrations/')).length,
        glbDownloads: (() => { const links = [...document.querySelectorAll('[aria-labelledby="art09-pack-title"] a[download]')]; return { total: links.length, names: links.map((link) => link.download), first: links[0]?.getAttribute('href') ?? null }; })(),
        loadedArtImages: images.filter((image) => image.complete && image.naturalWidth > 0).length,
        firstScreenshot: (() => { const image = images.find((item) => item.src.includes('/hrtech-demo/')); if (!image) return null; const rect = image.getBoundingClientRect(); return { src: image.currentSrc, width: image.naturalWidth, height: image.naturalHeight, display: getComputedStyle(image).display, opacity: getComputedStyle(image).opacity, rect: [rect.width, rect.height] }; })(),
      };
    });
    const glbResponse = await page.evaluate(async (href) => {
      const response = await fetch(href);
      const bytes = new Uint8Array(await response.arrayBuffer());
      return { ok: response.ok, type: response.headers.get('content-type'), magic: String.fromCharCode(...bytes.slice(0, 4)), version: new DataView(bytes.buffer).getUint32(4, true) };
    }, evidence.glbDownloads.first);
    evidence.glbResponse = glbResponse;
    const firstViewerButton = page.getByRole('button', { name: 'Xem 3D' }).first();
    await firstViewerButton.click();
    const glbDialog = page.getByRole('dialog', { name: /Xem mô hình 3D/ });
    await glbDialog.waitFor({ state: 'visible' });
    const viewerCanvas = glbDialog.locator('canvas');
    await page.waitForFunction(() => document.querySelector('[role="dialog"] canvas')?.dataset.modelLoaded === 'true' || Boolean(document.querySelector('[role="dialog"] [role="alert"]')), undefined, { timeout: 10000 });
    const viewerStatus = await page.evaluate(() => {
      const canvas = document.querySelector('[role="dialog"] canvas');
      return { loaded: canvas?.dataset.modelLoaded === 'true', yaw: canvas?.dataset.yaw, message: document.querySelector('[role="dialog"] [role="status"], [role="dialog"] [role="alert"]')?.textContent?.trim() ?? '' };
    });
    if (!viewerStatus.loaded) throw new Error(`GLB WebGL viewer failed: ${JSON.stringify(viewerStatus)}`);
    if (viewport.width === 1440) await glbDialog.screenshot({ path: path.join(screenshotDir, 'art09-webgl-viewer.png') });
    const closeViewerButton = glbDialog.getByRole('button', { name: 'Đóng trình xem mô hình 3D' });
    const resetViewerButton = glbDialog.getByRole('button', { name: /Đặt lại góc nhìn/ });
    await closeViewerButton.focus(); await page.keyboard.press('Shift+Tab');
    const reverseTabTrapped = await resetViewerButton.evaluate((button) => document.activeElement === button);
    await page.keyboard.press('Tab');
    const forwardTabTrapped = await closeViewerButton.evaluate((button) => document.activeElement === button);
    if (!reverseTabTrapped || !forwardTabTrapped) throw new Error('Tab focus escaped the GLB dialog.');
    await viewerCanvas.focus(); await page.keyboard.press('ArrowRight');
    const rotatedYaw = await viewerCanvas.getAttribute('data-yaw');
    if (rotatedYaw === viewerStatus.yaw) throw new Error('Arrow-key rotation did not update the 3D view.');
    const canvasBounds = await viewerCanvas.boundingBox();
    if (!canvasBounds) throw new Error('GLB canvas has no visible layout box.');
    await page.mouse.move(canvasBounds.x + canvasBounds.width / 2, canvasBounds.y + canvasBounds.height / 2);
    await page.mouse.down(); await page.mouse.move(canvasBounds.x + canvasBounds.width / 2 + 45, canvasBounds.y + canvasBounds.height / 2 + 12); await page.mouse.up();
    const draggedYaw = await viewerCanvas.getAttribute('data-yaw');
    if (draggedYaw === rotatedYaw) throw new Error('Pointer dragging did not rotate the 3D view.');
    await page.keyboard.press('Escape'); await glbDialog.waitFor({ state: 'detached' });
    const focusRestored = await firstViewerButton.evaluate((button) => document.activeElement === button);
    if (!focusRestored) throw new Error('Closing the GLB viewer did not restore focus to its trigger.');
    evidence.glbViewer = { loaded: viewerStatus.loaded, keyboardRotation: rotatedYaw !== viewerStatus.yaw, pointerRotation: draggedYaw !== rotatedYaw, focusTrap: reverseTabTrapped && forwardTabTrapped, focusRestored };
    if (evidence.cards !== 15 || evidence.artImages !== 116 || evidence.teamConcepts !== 5 || evidence.officeConcepts !== 7 || evidence.culturePhotos !== 14 || evidence.cultureScenes !== 16 || evidence.demoScreenshots !== 16 || evidence.demoWebpImages !== 15 || evidence.isometricScenes !== 24 || evidence.glbDownloads.total !== 24 || evidence.glbDownloads.names.length !== 24 || !glbResponse.ok || glbResponse.magic !== 'glTF' || glbResponse.version !== 2 || evidence.loadedArtImages !== 116 || evidence.referenceImages.total !== 76 || evidence.referenceImages.loaded !== 76 || evidence.referenceImages.webp !== 76 || evidence.document > viewport.width || evidence.sectionWidth > viewport.width || !evidence.targetCount) {
      throw new Error(`Responsive ART inventory failed: ${JSON.stringify(evidence)}`);
    }
    if (runtimeErrors.length) throw new Error(`Runtime errors: ${runtimeErrors.join('; ')}`);
    console.log(`${viewport.width}px: 15 ART groups, ${evidence.loadedArtImages}/116 assets (${evidence.teamConcepts} ART01 + ${evidence.officeConcepts} ART02 WebP concepts, 16 culture scenes, ${evidence.demoScreenshots} product screenshots (${evidence.demoWebpImages} WebP)), ${evidence.glbDownloads.total} GLB downloads + 3D WebGL/keyboard/pointer/focus PASS, ${evidence.referenceImages.loaded}/76 reference images (${evidence.referenceImages.webp} WebP), ${evidence.document}px document width, no runtime errors${viewport.width === 1440 ? `; screenshot image ${JSON.stringify(evidence.firstScreenshot)}` : ''}`);
    if (viewport.width === 1440) {
      for (const code of ['art03', 'art05', 'art09', 'art11', 'art13', 'art15']) {
        const pack = page.locator(`[aria-labelledby="${code}-pack-title"]`);
        await pack.screenshot({ path: path.join(screenshotDir, `${code}.png`) });
        if (code === 'art05') await pack.locator('img[src*="hrtech-demo"]').first().screenshot({ path: path.join(screenshotDir, 'art05-first-product.png') });
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
  preview.kill();
}
