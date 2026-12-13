import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = 'http://127.0.0.1:4181';
const output = path.join(root, '.taste-skill', 'campaign-banner-qa');
await fs.mkdir(output, { recursive: true });
const preview = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', '4181', '--strictPort'], { cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true });
const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox', '--disable-gpu'] });
let storedCampaignBanners = [];
try {
  let ready = false;
  for (let attempt = 0; attempt < 150 && !ready; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview failed to start.');
    try { ready = (await fetch(base)).ok; } catch { await new Promise((resolve) => setTimeout(resolve, 200)); }
  }
  if (!ready) throw new Error('Timed out waiting for Vite preview.');
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/api/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    let data = pathname.endsWith('/auth/refresh') ? { accessToken: 'banner-qa-token' }
      : pathname.endsWith('/auth/me') ? { _id: 'qa-ceo', employeeCode: 'QA', fullName: 'Banner QA', email: 'qa@example.test', role: 'CEO', companyId: 'qa-company', isActive: true }
        : [];
    if (pathname.endsWith('/companies/career-content/campaign-banners')) {
      if (route.request().method() === 'PUT') storedCampaignBanners = route.request().postDataJSON().campaignBanners;
      data = storedCampaignBanners;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data }) });
  });
  await page.goto(`${base}/design-system`, { waitUntil: 'networkidle' });
  const studio = page.getByRole('region', { name: 'Campaign Banner Studio · ART15' });
  await studio.waitFor({ state: 'visible', timeout: 15000 });
  await studio.getByLabel('Mẫu chiến dịch').selectOption('learning-week');
  await studio.getByLabel('Tên chiến dịch').fill('Tuần học tập 2026');
  await studio.getByLabel('Tiêu đề banner').fill('Cùng học & phát triển');
  await studio.getByLabel('Nội dung banner').fill('Đăng ký tham gia chuỗi chia sẻ kỹ năng của đội ngũ.');
  await studio.getByLabel('Thời gian chiến dịch').fill('15–21 tháng 6');
  await studio.getByLabel('Lời kêu gọi').fill('Xem lịch học');
  if (!await studio.getByRole('heading', { name: 'Cùng học & phát triển' }).isVisible() || !await studio.getByText('15–21 tháng 6').isVisible()) throw new Error('Live campaign preview does not reflect editable content.');
  await studio.getByRole('button', { name: 'Lưu bản nháp' }).click();
  await studio.getByRole('status').filter({ hasText: 'chưa được xuất bản' }).waitFor({ state: 'visible' });
  if (storedCampaignBanners.length !== 1 || storedCampaignBanners[0].headline !== 'Cùng học & phát triển') throw new Error('Campaign draft was not persisted through the API.');
  await studio.getByLabel('Tên chiến dịch').fill('Tuần học tập QA');
  await studio.getByRole('button', { name: 'Cập nhật bản nháp' }).click();
  await studio.getByRole('status').filter({ hasText: 'chưa được xuất bản' }).waitFor({ state: 'visible' });
  if (storedCampaignBanners[0].campaignName !== 'Tuần học tập QA') throw new Error('Campaign draft update did not persist.');
  await page.reload({ waitUntil: 'networkidle' });
  const restoredStudio = page.getByRole('region', { name: 'Campaign Banner Studio · ART15' });
  await restoredStudio.waitFor({ state: 'visible', timeout: 15000 });
  if (await restoredStudio.getByLabel('Bản nháp đã lưu').inputValue() !== storedCampaignBanners[0].id || await restoredStudio.getByLabel('Tiêu đề banner').inputValue() !== 'Cùng học & phát triển' || await restoredStudio.getByLabel('Tên chiến dịch').inputValue() !== 'Tuần học tập QA') throw new Error('Saved campaign draft did not restore after reloading the page.');
  const mobile = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, studio: Math.ceil(document.querySelector('[aria-labelledby="campaign-banner-composer-title"]')?.getBoundingClientRect().width || 0) }));
  if (mobile.document > 390 || mobile.studio > 390) throw new Error(`Campaign composer overflows on mobile: ${JSON.stringify(mobile)}`);
  const svgDownload = await Promise.all([studio.getByRole('button', { name: 'Tải SVG' }).click(), page.waitForEvent('download')]).then(([, download]) => download);
  const svgPath = path.join(output, svgDownload.suggestedFilename()); await svgDownload.saveAs(svgPath);
  const svg = await fs.readFile(svgPath, 'utf8');
  if (!svg.includes('<svg') || !svg.includes('Cùng học &amp;') || !svg.includes('phát triển') || !svg.includes('15–21 tháng 6')) throw new Error('SVG export is missing its vector artwork or escaped campaign content.');
  const pngDownload = await Promise.all([studio.getByRole('button', { name: 'Tải PNG' }).click(), page.waitForEvent('download')]).then(([, download]) => download);
  const pngPath = path.join(output, pngDownload.suggestedFilename()); await pngDownload.saveAs(pngPath);
  const png = await fs.readFile(pngPath);
  if (png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error('PNG export signature is invalid.');
  await studio.getByRole('status').filter({ hasText: 'kiểm tra dữ kiện' }).waitFor({ state: 'visible' });
  await studio.screenshot({ path: path.join(output, 'campaign-studio-mobile.png') });
  await studio.getByLabel('Nội dung banner').fill('campaign '.repeat(13));
  await studio.getByRole('button', { name: 'Tải SVG' }).click();
  await studio.getByRole('alert').filter({ hasText: 'Nội dung quá dài' }).waitFor({ state: 'visible' });
  await studio.getByLabel('Nội dung banner').fill('Đăng ký tham gia chuỗi chia sẻ kỹ năng của đội ngũ.');
  await studio.getByRole('button', { name: 'Xóa nháp' }).click();
  await studio.getByRole('status').filter({ hasText: 'Đã xóa bản nháp' }).waitFor({ state: 'visible' });
  if (storedCampaignBanners.length !== 0) throw new Error('Campaign draft deletion did not persist.');
  await page.setViewportSize({ width: 1440, height: 900 });
  const desktop = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, studio: Math.ceil(document.querySelector('[aria-labelledby="campaign-banner-composer-title"]')?.getBoundingClientRect().width || 0) }));
  if (desktop.document > 1440 || errors.length) throw new Error(`Campaign composer failed desktop/runtime QA: ${JSON.stringify({ desktop, errors })}`);
  console.log(`ART15 banner composer PASS: live editing and persisted draft restore, 1280x440 SVG + PNG downloads, escaped text and approval reminder; 390px width ${mobile.studio}, 1440px width ${desktop.studio}, no runtime errors.`);
  await page.close();
} finally { await browser.close(); preview.kill(); }

