import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previewUrl = 'http://127.0.0.1:4174';
const screenshotDir = path.join(root, '.taste-skill', 'employee-hub-assets-qa');
fs.mkdirSync(screenshotDir, { recursive: true });
const preview = spawn(process.execPath, [
  path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'),
  'preview', '--host', '127.0.0.1', '--port', '4174', '--strictPort',
], { cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true });
const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  args: ['--no-sandbox', '--disable-gpu'],
});

try {
  let ready = false;
  for (let attempt = 0; attempt < 75 && !ready; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview could not start on port 4174.');
    try { ready = (await fetch(previewUrl)).ok; } catch { await new Promise((resolve) => setTimeout(resolve, 200)); }
  }
  if (!ready) throw new Error('Timed out waiting for production preview.');

  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    let published = [];
    let failOnce = true;
    let uploadWasMultipart = false;
    await page.route('**/socket.io/**', (route) => route.abort());
    await page.route('**/api/**', async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.pathname.endsWith('/auth/refresh')) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { accessToken: 'visual-qa-token' } }) });
      }
      if (url.pathname.endsWith('/auth/me')) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { _id: 'qa-user', employeeCode: 'QA', fullName: 'Visual QA', email: 'qa@example.test', role: 'CEO', companyId: 'qa-company', isActive: true } }) });
      }
      if (url.pathname.endsWith('/companies/employee-hub')) {
        return route.fulfill({ json: { success: true, data: { learningPaths: published } } });
      }
      if (url.pathname.endsWith('/companies/employee-hub/learning-progress')) {
        const { pathId, itemId, completed } = request.postDataJSON();
        if (request.method() !== 'PATCH' || pathId !== published[0].id || itemId !== published[0].items[0].id) throw Error('Wrong lesson');
        if (failOnce) {
          failOnce = false;
          return route.fulfill({ status: 503, json: { success: false } });
        }
        published[0].items[0].completed = completed;
        return route.fulfill({ json: { success: true } });
      }
      if (url.pathname.endsWith('/companies/employee-hub/content')) {
        if (request.method() === 'PUT') {
          const content = request.postDataJSON();
          published = content.learningPaths.filter(path => path.published);
          published[0].items.push({ ...published[0].items[0], id: 'second', title: 'Định hướng nghề nghiệp', url: '/docs/next.pdf' });
          if (!content.learningPaths?.some((path) => path.published && path.items?.length)) throw new Error('Learning CMS did not submit a published path with at least one lesson.');
          return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { events: content.events, onboardingGuides: content.onboardingGuides, learningPaths: content.learningPaths, surveys: content.surveys } }) });
        }
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: {
          events: [{ id: 'townhall', title: 'Town Hall', description: 'Cập nhật tháng', imageUrl: '', startsAt: new Date(Date.now() + 86400000).toISOString(), endsAt: null, location: 'Phòng họp', published: false }],
          onboardingGuides: [{ id: 'handbook', title: 'Sổ tay nhân viên', description: 'Hướng dẫn hội nhập', url: 'https://example.test/handbook', imageUrl: '', order: 0, published: false }],
          learningPaths: [],
          surveys: [], anonymousFeedback: [],
        } }) });
      }
      if (url.pathname.endsWith('/companies/assets') && request.method() === 'POST') {
        const contentType = request.headers()['content-type'] || '';
        const body = request.postDataBuffer()?.toString('latin1') || '';
        uploadWasMultipart = contentType.includes('multipart/form-data; boundary=')
          && body.includes('name="assetRole"') && body.includes('event');
        return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ success: true, data: { url: 'https://res.cloudinary.com/qa/event.webp', assetRole: 'event' } }) });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [] }) });
    });
    await page.route('https://res.cloudinary.com/qa/**', (route) => route.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180"><rect width="320" height="180" fill="#635bff"/><circle cx="260" cy="52" r="22" fill="#a9a4ff"/></svg>' }));

    await page.goto(`${previewUrl}/employee-hub-cms`, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'Sự kiện, Đào tạo & Hướng dẫn nhân viên' }).waitFor({ state: 'visible', timeout: 15000 });
    const file = page.locator('input[type="file"]').first();
    await file.setInputFiles({ name: 'townhall.jpg', mimeType: 'image/jpeg', buffer: Buffer.from([0xff, 0xd8, 0xff, 0xdb]) });
    await page.waitForFunction(() => [...document.querySelectorAll('input')].some((input) => input.value === 'https://res.cloudinary.com/qa/event.webp'), undefined, { timeout: 10000 });
    await page.waitForFunction(() => {
      const image = document.querySelector('img[alt="Xem trước: Ảnh sự kiện đã duyệt"]');
      return image?.complete && image.naturalWidth > 0;
    }, undefined, { timeout: 10000 });
    if (!uploadWasMultipart) throw new Error('Upload request did not use multipart/form-data with its boundary.');
    await page.getByRole('button', { name: 'Thêm lộ trình' }).click();
    await page.getByLabel('Tên lộ trình').fill('Hội nhập nhân viên mới');
    await page.getByRole('button', { name: 'Thêm bài học' }).click();
    await page.getByLabel('Tên bài học').fill('Văn hóa và quy trình');
    await page.getByLabel('Liên kết bài học').fill('https://example.test/learning/intro');
    await page.getByLabel('Hiện với nhân viên').check();
    await page.getByRole('button', { name: 'Lưu nội dung' }).click();
    await page.getByRole('status').filter({ hasText: 'Đã lưu.' }).waitFor({ state: 'visible', timeout: 5000 });
    const layout = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
    if (layout.document > viewport.width) throw new Error(`Employee Hub CMS overflows at ${viewport.width}px: ${JSON.stringify(layout)}`);
    if (errors.length) throw new Error(`Runtime errors: ${errors.join('; ')}`);
    console.log(`${viewport.width}px: image upload uses multipart boundary, preview value assigned, no horizontal overflow or runtime errors`);
    if (viewport.width === 1440) await page.screenshot({ path: path.join(screenshotDir, 'employee-hub-cms.png'), fullPage: true });
    await page.goto(previewUrl + '/learning');
    page.setDefaultTimeout(8000);
    const search = page.getByRole('searchbox', { name: 'Tìm bài học' });
    await search.fill('missing');
    await page.getByText('Không tìm thấy lộ trình phù hợp.').waitFor();
    await search.fill('dinh huong');
    const mark = page.getByRole('button', { name: 'Đánh dấu hoàn thành: Văn hóa và quy trình' });
    await mark.click();
    await page.getByText('Chưa lưu được tiến độ. Hãy thử lại.').waitFor();
    await mark.click();
    const next = page.getByRole('link', { name: /Học tiếp · Định hướng/ });
    await next.waitFor();
    await page.reload();
    if (await next.getAttribute('href') !== '/docs/next.pdf') throw Error('Incorrect resume link');
    await page.getByLabel('Lọc tiến độ').selectOption('active');
    await page.getByRole('button', { name: 'Bỏ đánh dấu hoàn thành: Văn hóa và quy trình' }).click();
    await page.getByText('Không tìm thấy lộ trình phù hợp.').waitFor();
    await page.getByRole('button', { name: 'Xóa bộ lọc' }).click();
    await mark.waitFor();
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth) || errors.length) throw Error('Learning layout/runtime: ' + errors.join());
    await page.screenshot({ path: path.join(screenshotDir, 'learning-' + viewport.width + '.png') });
    console.log(viewport.width, 'Learning publication, filter, retry, reload and undo passed');
    await page.close();
  }
} finally {
  await browser.close();
  preview.kill();
}
