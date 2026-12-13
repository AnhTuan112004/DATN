import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previewUrl = 'http://127.0.0.1:4177';
const preview = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', '4177', '--strictPort'], {
  cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true,
});
const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox', '--disable-gpu'] });
const articles = [
  { id: 'news-1', title: 'Ngày hội khám phá dữ liệu', slug: 'ngay-hoi-du-lieu', category: 'Văn hóa', excerpt: 'Đồng nghiệp cùng chia sẻ ý tưởng dữ liệu.', body: 'Một câu chuyện về hoạt động nội bộ.', coverImageUrl: '/images/careers/team-concept.jpg', authorName: 'People Team', status: 'PUBLISHED', publishedAt: '2026-12-01T00:00:00.000Z' },
  { id: 'news-2', title: 'Công cụ mới cho nhóm sản phẩm', slug: 'cong-cu-san-pham', category: 'Sản phẩm', excerpt: 'Cập nhật các công cụ hỗ trợ làm việc.', body: 'Thông tin sản phẩm đã được duyệt.', coverImageUrl: '/images/careers/product-mockup.jpg', authorName: 'Product Team', status: 'PUBLISHED', publishedAt: '2026-12-02T00:00:00.000Z' },
];
const runtimeErrors = [];

try {
  let ready = false;
  for (let attempt = 0; attempt < 75 && !ready; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview could not start on port 4177.');
    try { ready = (await fetch(previewUrl)).ok; } catch { await new Promise((resolve) => setTimeout(resolve, 200)); }
  }
  if (!ready) throw new Error('Timed out waiting for the production preview.');

  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    const page = await browser.newPage({ viewport });
    page.on('pageerror', (error) => runtimeErrors.push(error.message));
    await page.route('**/api/recruitment/public/content', (route) => route.fulfill({
      status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { companyName: 'PeopleInsight QA', brand: { logoUrl: '/images/careers/product-mockup.webp', accentColor: '#0B6E69' }, newsArticles: articles } }),
    }));
    await page.goto(`${previewUrl}/newsroom`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Tin tức & câu chuyện' }).waitFor({ state: 'visible', timeout: 15000 });
    const brandLink = page.getByRole('link', { name: 'PeopleInsight QA Careers' });
    await brandLink.waitFor({ state: 'visible' });
    if (await brandLink.locator('img').getAttribute('src') !== '/images/careers/product-mockup.webp' || await brandLink.locator('span span').evaluate((element) => getComputedStyle(element).color) !== 'rgb(11, 110, 105)') throw new Error('Newsroom did not apply the approved brand logo/accent.');
    const filters = page.getByRole('group', { name: 'Lọc bản tin theo chuyên mục' });
    await filters.waitFor({ state: 'visible' });
    const links = page.getByRole('link', { name: /^Đọc bài viết:/ });
    if (await links.count() !== 2 || await page.getByRole('link', { name: 'Đọc bài viết: Ngày hội khám phá dữ liệu', exact: true }).count() !== 1 || await page.getByRole('link', { name: 'Đọc bài viết: Công cụ mới cho nhóm sản phẩm', exact: true }).count() !== 1) {
      throw new Error('Newsroom article links are not uniquely named.');
    }
    await filters.getByRole('button', { name: 'Văn hóa', exact: true }).click();
    if (await page.locator('main article').count() !== 1 || await page.getByRole('heading', { name: articles[0].title }).count() !== 1) throw new Error('Newsroom category filter did not show only matching articles.');
    const layout = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
    if (layout.document > viewport.width) throw new Error(`Newsroom overflows at ${viewport.width}px: ${JSON.stringify(layout)}`);
    await page.getByRole('link', { name: `Đọc bài viết: ${articles[0].title}` }).click();
    await page.getByRole('heading', { name: articles[0].title }).waitFor({ state: 'visible' });
    const articleImage = page.getByAltText(`Ảnh bìa: ${articles[0].title}`);
    await articleImage.waitFor({ state: 'visible' });
    await articleImage.evaluate((image) => image.decode());
    if (await articleImage.evaluate((image) => image.naturalWidth) < 1) throw new Error('Newsroom article cover image did not load.');
    if (await page.getByRole('link', { name: 'Careers', exact: true }).count() < 1) throw new Error('Newsroom article does not offer a route back to Careers.');
    console.log(`${viewport.width}px Newsroom: named article links, category filter, article image and detail route render without horizontal overflow.`);
    await page.close();
  }
  if (runtimeErrors.length) throw new Error(`Browser runtime errors: ${runtimeErrors.join('; ')}`);
  console.log('Newsroom responsive/accessibility QA PASS.');
} finally {
  await browser.close();
  preview.kill();
}
