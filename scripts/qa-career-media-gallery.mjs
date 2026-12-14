import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previewUrl = 'http://127.0.0.1:4199';
const outputDir = path.join(root, '.taste-skill', 'career-media-qa');
fs.mkdirSync(outputDir, { recursive: true });
const preview = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', '4199', '--strictPort'], {
  cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true,
});
const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox', '--disable-gpu'] });

const approvedGalleryItem = {
  id: 'qa-culture-approved', category: 'CULTURE', source: 'COMPANY', title: 'Đội ngũ sản phẩm',
  altText: 'Đồng nghiệp cùng trao đổi quanh bản mẫu sản phẩm', imageUrl: 'https://res.cloudinary.com/peopleinsight-test/image/upload/team.webp',
};
const publicProduct = { teamName: 'Studio QA', technologies: ['React', 'Express'], videoUrl: 'https://example.test/demo.mp4', id: 'qa-product', title: 'PeopleInsight Suite', category: 'Nền tảng HRTech', description: 'Bộ công cụ quản trị nhân sự được doanh nghiệp quản lý nội dung.', imageUrl: '/images/careers/product-mockup.jpg', source: 'CONCEPT', externalUrl: '' };
const mockJobs = [
  { _id: 'job-intern', title: 'Thực tập Phân tích dữ liệu', departmentId: { _id: 'dept-data', name: 'Dữ liệu' }, jobDescription: 'Cơ hội thực tập dữ liệu.', requirements: { experienceYears: 0, skills: ['SQL'] }, salaryRange: {}, status: 'OPEN' },
  { _id: 'job-junior', title: 'Thiết kế sản phẩm Junior', departmentId: { _id: 'dept-design', name: 'Thiết kế' }, jobDescription: 'Thiết kế trải nghiệm số.', workDetails: { mode: 'HYBRID', location: 'Đà Nẵng', growth: 'Có người hướng dẫn' }, requirements: { minYearsOfExp: 2, skills: ['Figma'] }, salaryRange: {}, status: 'OPEN' },
  { _id: 'job-senior', title: 'Kỹ sư dữ liệu Senior', departmentId: { _id: 'dept-data', name: 'Dữ liệu' }, jobDescription: 'Xây dựng nền tảng dữ liệu.', requirements: { experienceYears: 4, skills: ['SQL'] }, salaryRange: {}, status: 'OPEN' },
  { _id: 'job-unknown', title: 'Chuyên viên Nhân sự', departmentId: { _id: 'dept-people', name: 'Nhân sự' }, jobDescription: 'Hỗ trợ hoạt động nhân sự.', requirements: { skills: ['Giao tiếp'] }, salaryRange: {}, status: 'OPEN' },
];
const cmsContent = { brandLogoUrl: '', brandAccentColor: '#635BFF', heroKicker: '', heroTitle: '', heroDescription: '', heroImageUrl: '', heroImageApprovedForPublic: false, departmentHighlights: [], officeTour: [], mediaGallery: [], products: [], newsArticles: [] };
const runtimeErrors = [];
let cmsSavedPayload;

try {
  let ready = false;
  const deadline = Date.now() + 90000;
  while (!ready && Date.now() < deadline) {
    if (preview.exitCode !== null) throw new Error('Vite preview could not start on port 4199.');
    try { ready = (await fetch(previewUrl, { method: 'HEAD', signal: AbortSignal.timeout(4000) })).ok; } catch { /* Vite is still starting. */ }
    if (!ready) await new Promise(resolve => setTimeout(resolve, 250));
  }
  if (!ready) throw new Error('Timed out waiting for production preview.');

  const optimizedCareerAssets = [
    '/images/careers/team-concept.webp', '/images/careers/office-concept.webp', '/images/careers/product-mockup.webp',
    '/images/master-design-v1-6/office-product-01.webp', '/images/master-design-v1-6/office-product-02.webp',
    '/images/master-design-v1-6/team-wide-01.webp', '/images/master-design-v1-6/team-wide-02.webp',
    '/images/master-design-v1-6/office-wide-01.webp', '/images/master-design-v1-6/product-device-01.webp',
    '/images/careers/stock-v1-6/team-diverse-collaboration.webp',
    '/images/careers/stock-v1-6/team-laptop-collaboration.webp',
    '/images/careers/stock-v1-6/team-whiteboard-workshop.webp',
    '/images/careers/stock-v1-6/team-six-colleagues.webp',
    '/images/careers/stock-v1-6/office-seongnam-meeting-room.webp',
    '/images/careers/stock-v1-6/culture-team-celebration.webp',
    '/images/careers/stock-v1-6/culture-team-huddle.webp',
  ];
  for (const assetPath of optimizedCareerAssets) {
    const response = await fetch(`${previewUrl}${assetPath}`);
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/webp') || Number(response.headers.get('content-length') || 0) < 1000) {
      throw new Error(`Optimized Career image is missing or has an invalid response: ${assetPath} (${response.status}, ${response.headers.get('content-type')}).`);
    }
  }
  console.log(`Production image delivery: ${optimizedCareerAssets.length}/${optimizedCareerAssets.length} WebP assets served with image/webp content type.`);

  for (const viewport of [{ width: 360, height: 800 }, { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    const page = await browser.newPage({ viewport });
    const stock = { id: 'stock-culture', category: 'CULTURE', source: 'CONCEPT', title: 'Cùng ăn mừng', altText: 'Đồng nghiệp ăn mừng', imageUrl: '/images/careers/stock-v1-6/culture-team-celebration.webp' };
    let offlinePhoto = true;
    await page.route(approvedGalleryItem.imageUrl, route => {
      if (offlinePhoto) return route.fulfill({ status: 503, body: '' });
      return route.fulfill({ path: path.join(root, 'frontend/public/images/careers/team-concept.webp'), contentType: 'image/webp', headers: { 'Cache-Control': 'no-store' } });
    });
    page.on('pageerror', (error) => runtimeErrors.push(error.message));
    await page.route('**/api/**', async (route) => {
      const url = new URL(route.request().url());
      const pathname = url.pathname;
      const method = route.request().method();
      let data = [];
      if (pathname.endsWith('/auth/refresh')) data = { accessToken: 'career-media-qa-token' };
      else if (pathname.endsWith('/auth/me')) data = { _id: 'qa', employeeCode: 'QA', fullName: 'Visual QA', email: 'qa@example.test', role: 'CEO', companyId: 'qa', isActive: true };
      else if (pathname.endsWith('/recruitment/public/jobs')) data = mockJobs;
      else if (pathname.endsWith('/recruitment/public/jobs/job-intern/smart-fill') || pathname.endsWith('/smart-fill')) data = { suggestions: { fullName: 'Ứng viên Career QA', email: 'candidate.qa@example.test', phone: '0900000000', skills: ['SQL'] }, reviewNotes: ['CV chưa nhắc đến từ khóa: Figma.'] };
      else if (pathname.endsWith('/recruitment/public/locations')) data = [];
      else if (pathname.endsWith('/recruitment/public/content')) data = { companyName: 'Visual QA', brand: { logoUrl: '/images/careers/product-mockup.webp', accentColor: '#0B6E69' }, hero: { kicker: '', title: '', description: '', imageUrl: '' }, departmentHighlights: [], officeTour: [], mediaGallery: [approvedGalleryItem, stock], products: [publicProduct], newsArticles: [] };
      else if (pathname.endsWith('/companies/career-content') && method === 'GET') data = cmsContent;
      else if (pathname.endsWith('/companies/career-content') && method === 'PUT') data = { ...JSON.parse(route.request().postData() || '{}'), _id: 'qa-article' };
      else if (pathname.endsWith('/companies/assets') && method === 'POST') data = { url: '/images/careers/team-concept.jpg', assetRole: 'team' };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data }) });
    });

    await page.goto(`${previewUrl}/careers`, { waitUntil: 'domcontentloaded' });
    const brandLink = page.getByRole('link', { name: 'Visual QA, đầu trang' });
    await brandLink.waitFor({ state: 'visible' });
    if (await brandLink.locator('img').getAttribute('src') !== '/images/careers/product-mockup.webp') throw new Error('The approved Careers brand logo did not render.');
    const heroAccent = page.locator('section[style*="--career-accent"] p').first();
    if (await heroAccent.evaluate((element) => getComputedStyle(element).backgroundColor) !== 'rgb(11, 110, 105)' || await heroAccent.evaluate((element) => getComputedStyle(element).color) !== 'rgb(255, 255, 255)') throw new Error('The Careers brand accent was not applied with readable contrast.');
    const productSection = page.locator('#products');
    await productSection.getByText('Đội ngũ phát triển · Studio QA').waitFor();
    await productSection.getByLabel('Công nghệ sản phẩm').getByText('Express').waitFor();
    const film = productSection.getByLabel('Giới thiệu PeopleInsight AI', { exact: true });
    await film.evaluate(async video => {
      if (video.autoplay || !video.paused || !video.controls) throw Error('Video must start on demand');
      video.muted = true;
      await video.play();
    });
    await page.waitForFunction(() => document.querySelector('#products video').currentTime > 0.15);
    const meta = await film.evaluate(video => {
      video.pause();
      video.currentTime = 11;
      return [video.duration, video.videoWidth, video.videoHeight];
    });
    if (Math.abs(meta[0] - 24) > 0.1 || meta[1] !== 1280 || meta[2] !== 720) throw Error('Incorrect MP4 metadata');
    await page.waitForFunction(() => !document.querySelector('#products video').seeking);
    await film.screenshot({ path: path.join(outputDir, 'product-film-' + viewport.width + '.png') });
    await page.route('https://example.test/demo.mp4', route => route.abort());
    await productSection.getByRole('button', { name: 'Xem video sản phẩm' }).click();
    await productSection.getByRole('link', { name: 'Mở video sản phẩm' }).waitFor();
    console.log(viewport.width, 'Product film play/seek, team, stack and external fallback PASS');
    await page.getByRole('heading', { name: 'Sản phẩm và công nghệ.' }).waitFor({ state: 'visible', timeout: 15000 });
    if (!await productSection.getByRole('heading', { name: publicProduct.title }).isVisible() || !await productSection.getByText('Ảnh concept · minh họa').isVisible()) throw new Error('The published product showcase did not render with its concept label.');
    const gallery = page.locator('[data-ui="careers-gallery"]');
    await gallery.waitFor({ state: 'visible', timeout: 15000 });
    await gallery.scrollIntoViewIfNeeded();
    if (await gallery.locator('img').count() !== 6 || !await gallery.getByText('Ảnh concept AI').first().isVisible()) throw new Error('The default concept gallery did not render with its source label.');
    await page.getByRole('button', { name: 'Đội ngũ', exact: true }).click();
    if (await gallery.locator('img').count() !== 6) throw new Error('The team concept fallback did not render.');
    await page.getByRole('button', { name: 'Hoạt động và văn hóa', exact: true }).click();
    await gallery.getByText('Ảnh doanh nghiệp · đã duyệt').waitFor();
    await gallery.getByText(approvedGalleryItem.altText).waitFor();
    await page.getByText('Bộ ảnh đã duyệt để công khai').waitFor();
    await gallery.getByText('Ảnh minh họa · Unsplash').waitFor();
    const opener = gallery.getByRole('button', { name: /Xem ảnh lớn · Đội ngũ sản phẩm/ });
    await opener.press('Enter');
    const viewer = page.getByRole('dialog', { name: 'Xem ảnh lớn' });
    await viewer.getByRole('button', { name: 'Đóng ảnh' }).waitFor();
    await viewer.getByRole('button', { name: 'Thử lại' }).waitFor();
    offlinePhoto = false;
    await viewer.getByRole('button', { name: 'Thử lại' }).click();
    await viewer.getByAltText(approvedGalleryItem.altText).evaluate(img => img.decode());
    await page.keyboard.press('ArrowLeft');
    await viewer.getByText('Ảnh minh họa · Unsplash').waitFor();
    await viewer.getByAltText(stock.altText).evaluate(img => img.decode());
    if (await viewer.evaluate(el => el.scrollWidth > el.clientWidth || el.getBoundingClientRect().right > innerWidth)) throw new Error('Gallery viewer overflows.');
    await viewer.getByRole('button', { name: 'Ảnh tiếp theo' }).click();
    await viewer.getByText('Ảnh doanh nghiệp · đã duyệt').waitFor();
    await page.keyboard.press('Escape');
    await viewer.waitFor({ state: 'hidden' });
    if (!await opener.evaluate(el => document.activeElement === el)) throw new Error('Gallery focus was not restored.');
    await opener.getByAltText(approvedGalleryItem.altText).evaluate(img => img.decode());
    await page.getByRole('button', { name: 'Không gian', exact: true }).click();
    if (!await gallery.getByText('Ảnh concept AI').first().isVisible()) throw new Error('The concept fallback was not shown for an empty office category.');
    const firstJobCard = page.locator('#jobs article').first();
    const firstJobTitle = await firstJobCard.locator('h3').innerText();
    await firstJobCard.getByRole('button', { name: `Lưu vị trí ${firstJobTitle}` }).click();
    if (await firstJobCard.getByRole('button', { name: `Bỏ lưu vị trí ${firstJobTitle}` }).getAttribute('aria-pressed') !== 'true') throw new Error('Saving a job did not update its accessible pressed state.');
    await firstJobCard.locator('summary').click();
    if (!await firstJobCard.locator('details').innerText().then((text) => text.includes('Cơ hội thực tập dữ liệu.'))) throw new Error('The expanded job details did not show the full description.');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Sản phẩm và công nghệ.' }).waitFor({ state: 'visible', timeout: 15000 });
    const savedJobsFilter = page.locator('#jobs').getByRole('button', { name: /Vị trí đã lưu/ });
    await savedJobsFilter.click();
    if (await page.locator('#jobs article').count() !== 1 || !await page.locator('#jobs').getByRole('heading', { name: firstJobTitle }).isVisible()) throw new Error('Saved jobs did not persist and filter after reloading Careers.');
    const savedJobCard = page.locator('#jobs article').first();
    await savedJobCard.getByRole('button', { name: `Bỏ lưu vị trí ${firstJobTitle}` }).click();
    if (await page.locator('#jobs article').count() !== 0 || !await page.locator('#jobs').getByText('Bạn chưa lưu vị trí nào.').isVisible()) throw new Error('Removing the last saved job did not show the saved-list empty state.');
    await page.locator('#jobs').getByRole('button', { name: /Vị trí đã lưu/ }).click();
    await page.getByLabel('Mức kinh nghiệm').selectOption('Intern');
    const filteredTitles = await page.locator('#jobs article h3').allTextContents();
    if (filteredTitles.length !== 1 || filteredTitles[0] !== 'Thực tập Phân tích dữ liệu') throw new Error(`Experience filter included jobs without matching stated experience: ${JSON.stringify(filteredTitles)}`);
    await page.getByLabel('Mức kinh nghiệm').selectOption('');
    for (const title of ['Thực tập Phân tích dữ liệu', 'Thiết kế sản phẩm Junior', 'Kỹ sư dữ liệu Senior']) await page.locator('#jobs article').filter({ has: page.getByRole('heading', { name: title }) }).getByRole('button', { name: 'So sánh' }).click();
    await page.locator('#jobs article').filter({ has: page.getByRole('heading', { name: 'Chuyên viên Nhân sự' }) }).getByRole('button', { name: 'So sánh' }).click();
    if (!await page.getByRole('status').filter({ hasText: 'Bạn đã chọn đủ 3 vị trí' }).isVisible()) throw new Error('The comparison limit did not explain how to proceed.');
    const comparison = page.locator('#comparison');
    if (await comparison.locator('tbody tr').count() !== 7) throw Error('Missing comparison criteria');
    for (const text of ['Kết hợp', 'Đà Nẵng', 'Có người hướng dẫn', 'Từ 2 năm', 'Không yêu cầu kinh nghiệm']) {
      if (await comparison.getByText(text, { exact: true }).count() !== 1) throw Error('Comparison missing ' + text);
    }
    if (await comparison.locator('tbody tr').filter({ hasText: 'Nơi làm việc' }).getByText('Chưa công bố').count() !== 2) throw Error('Undisclosed locations must stay unknown');
    if (await comparison.locator('thead a').count() !== 3) throw Error('Missing links to job details');
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw Error('Comparison overflow');
    console.log(viewport.width, 'Seven comparison criteria, both experience fields and missing details PASS');
    if ((await page.locator('#comparison thead th').count()) !== 4) throw new Error('Career comparison should keep exactly three selected jobs plus its criteria column.');
    await page.getByRole('button', { name: 'Danh sách gọn' }).click();
    if (await page.locator('#jobs article details').count() || await comparison.locator('thead a').count() !== 3) throw Error('Compact view lost selection or retained expanded cards');
    await page.getByLabel('Mức kinh nghiệm').selectOption('Intern');
    await page.getByRole('button', { name: 'Bỏ so sánh Thiết kế sản phẩm Junior' }).click();
    if (await comparison.locator('thead a').count() !== 2) throw Error('Removing a filtered position did not update comparison');
    await page.getByRole('button', { name: 'Bỏ so sánh Kỹ sư dữ liệu Senior' }).click();
    if (await comparison.count() || await page.locator('a[href="#comparison"]').count()) throw Error('A single selection should have no comparison link');
    if (await page.locator('#jobs article').count() !== 1 || await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw Error('Compact filter or mobile layout failed');
    await page.getByRole('button', { name: 'Xóa lựa chọn' }).click();
    await page.getByLabel('Mức kinh nghiệm').selectOption('');
    await page.getByRole('button', { name: 'Thẻ việc làm' }).click();
    console.log(viewport.width, 'Compact list and removing positions hidden by filters PASS');
    const applyButton = page.locator('#jobs article').first().getByRole('button', { name: 'Ứng tuyển' });
    await applyButton.click();
    const applicationDialog = page.getByRole('dialog', { name: 'Thực tập Phân tích dữ liệu' });
    await applicationDialog.waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Đóng cửa sổ ứng tuyển');
    await applicationDialog.getByLabel('Họ và tên').fill('Ứng viên Career QA');
    await applicationDialog.getByLabel('Email').fill('candidate.qa@example.test');
    await applicationDialog.getByLabel('Số điện thoại').fill('0900000000');
    await applicationDialog.getByLabel('Email').press('Enter');
    await applicationDialog.locator('[aria-current="step"]:focus').filter({ hasText: 'CV & kỹ năng' }).waitFor();
    await page.keyboard.press('Tab');
    if (!await applicationDialog.locator('#application-cv:focus').count()) throw new Error('CV picker is not next in keyboard order.');
    await applicationDialog.getByRole('button', { name: 'Lưu bản nháp' }).click();
    await applicationDialog.getByRole('status').filter({ hasText: 'Đã lưu bản nháp trong phiên tab này' }).waitFor({ state: 'visible' });
    await applicationDialog.getByRole('button', { name: 'Đóng cửa sổ ứng tuyển' }).click();
    await applyButton.click();
    await applicationDialog.getByRole('button', { name: 'Quay lại' }).click();
    await applicationDialog.getByLabel('Họ và tên').waitFor({ state: 'visible' });
    if (await applicationDialog.getByLabel('Họ và tên').inputValue() !== 'Ứng viên Career QA' || !await applicationDialog.getByRole('status').filter({ hasText: 'Đã khôi phục bản nháp trong tab này' }).isVisible()) throw new Error('Application Studio did not restore the saved tab-local draft.');
    await applicationDialog.getByRole('button', { name: 'Tiếp tục' }).click();
    await applicationDialog.locator('label[for="application-cv"]').evaluate((label) => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52])], 'candidate-qa.pdf', { type: 'application/pdf' }));
      label.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: transfer }));
      label.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }));
    });
    await applicationDialog.getByTitle('Bản xem trước CV PDF').waitFor({ state: 'visible' });
    if (viewport.width === 360) {
      const pending = page.waitForRequest(request => request.url().endsWith('/smart-fill'));
      let release;
      const gate = new Promise(resolve => { release = resolve; });
      await page.route('**/smart-fill', async route => {
        await gate;
        await route.fulfill({ json: { success: true, data: { suggestions: { fullName: 'CV cũ', skills: [] } } } });
      }, { times: 1 });
      await applicationDialog.getByRole('button', { name: /Đọc CV/ }).click();
      const request = await pending;
      const cancelled = page.waitForEvent('requestfailed', { predicate: item => item === request, timeout: 5000 });
      try {
        await applicationDialog.locator('#application-cv').setInputFiles({ name: 'replacement.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: Buffer.from('QA') });
        await cancelled;
      } finally { release(); }
      if (await applicationDialog.getByText('CV cũ').count()) throw new Error('Superseded Smart Fill result rendered.');
    }
    await applicationDialog.getByRole('button', { name: /Đọc CV/ }).click();
    await applicationDialog.getByText('CV Assistant · Checklist rà soát').waitFor({ state: 'visible' });
    if (!await applicationDialog.getByText(/CV chưa nhắc đến từ khóa: Figma/).isVisible()) throw new Error('CV Assistant did not show its transparent keyword review note.');
    await applicationDialog.getByRole('button', { name: /Áp dụng gợi ý để kiểm tra/ }).click();
    if (!await applicationDialog.getByRole('status').filter({ hasText: 'Đã áp dụng gợi ý' }).isVisible() || await applicationDialog.getByLabel('Kỹ năng liên quan').inputValue() !== 'SQL') throw new Error('Smart Fill suggestions were not applied for candidate review.');
    await applicationDialog.getByRole('button', { name: 'Lưu bản nháp' }).click();
    await applicationDialog.getByRole('button', { name: 'Đóng cửa sổ ứng tuyển' }).click();
    await applyButton.click();
    if (!await applicationDialog.getByRole('status').filter({ hasText: 'Tệp CV không được lưu' }).isVisible()) throw new Error('Restored draft did not explain that the local CV file must be selected again.');
    if (await applicationDialog.getByText('CV Assistant · Checklist rà soát').count()) throw new Error('Previous CV suggestions survived closing the application.');
    await applicationDialog.locator('label[for="application-cv"]').evaluate((label) => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52])], 'candidate-qa.pdf', { type: 'application/pdf' }));
      label.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }));
    });
    await applicationDialog.getByRole('button', { name: 'Thêm liên kết' }).click();
    await applicationDialog.getByLabel('Tên portfolio 1').fill('Demo');
    const portfolio = applicationDialog.getByLabel('URL portfolio 1');
    await portfolio.fill('http://example.test');
    if (await applicationDialog.getByRole('button', { name: 'Tiếp tục' }).isEnabled()) throw new Error('HTTP portfolio accepted');
    await portfolio.fill('https://example.test');
    await portfolio.press('Enter');
    await applicationDialog.locator('[aria-current="step"]:focus').filter({ hasText: 'Xác nhận' }).waitFor();
    for (const review of ['Ứng viên Career QA', 'candidate.qa@example.test', '0900000000', 'Demo']) if (!await applicationDialog.getByText(review, { exact: true }).isVisible()) throw new Error(`Application Studio profile review is missing ${review}.`);
    if (!await applicationDialog.getByText(/Đây chỉ là đối chiếu từ khóa, không xác nhận năng lực hoặc quyết định tuyển dụng/).isVisible()) throw new Error('Application Studio is missing the pre-submit keyword matching disclosure.');
    if (viewport.width === 360) {
      let attempts = 0;
      await page.route('**/apply', async route => {
        attempts++;
        const body = route.request().postDataBuffer()?.toString() || '';
        if (!body.includes('candidate-qa.pdf') || !body.includes('https://example.test')) throw new Error('Application payload missing CV or portfolio.');
        await route.fulfill(attempts === 1 ? { status: 503, json: { success: false, message: 'Thử lại sau' } } : { json: { success: true } });
      });
      const send = applicationDialog.getByRole('button', { name: 'Gửi hồ sơ' });
      await send.click();
      await applicationDialog.locator('[role="alert"]:focus').waitFor();
      await applicationDialog.getByRole('button', { name: 'Giữ hồ sơ và thử lại' }).click();
      await send.click();
      await applicationDialog.locator('[role="status"]:focus').filter({ hasText: 'Hồ sơ đã được gửi' }).waitFor();
      if (attempts !== 2 || await page.evaluate(() => Object.keys(sessionStorage).some(key => key.startsWith('peopleinsight-application-draft:')))) throw new Error('Unexpected submission count or leftover draft.');
    }
    await page.keyboard.press('Escape');
    await applicationDialog.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.activeElement?.textContent?.trim() === 'Ứng tuyển');
    const galleryImages = gallery.locator('img');
    await galleryImages.evaluateAll((images) => images.forEach((image) => { image.loading = 'eager'; }));
    await page.waitForFunction(() => [...document.querySelectorAll('[data-ui="careers-gallery"] img')].every((image) => image.complete && image.naturalWidth > 0), undefined, { timeout: 10000 });
    await galleryImages.evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
    const imageState = await galleryImages.evaluateAll((images) => images.map(({ alt, complete, naturalWidth }) => ({ alt, complete, naturalWidth })));
    const layout = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
    if (layout.document > viewport.width || imageState.some((item) => !item.alt || !item.complete || item.naturalWidth === 0)) throw new Error(`Public gallery layout/assets failed: ${JSON.stringify({ layout, imageState })}`);
    if (viewport.width === 390) await gallery.screenshot({ path: path.join(outputDir, 'careers-gallery-mobile.png') });
    console.log(`${viewport.width}px public Careers: approved image and concept fallback render, all gallery images have alt text, no overflow.`);
    await page.close();

    const fallbackPage = await browser.newPage({ viewport });
    fallbackPage.on('pageerror', (error) => runtimeErrors.push(error.message));
    await fallbackPage.route('**/api/**', async (route) => {
      const pathname = new URL(route.request().url()).pathname;
      let data = [];
      if (pathname.endsWith('/auth/refresh')) data = { accessToken: 'culture-fallback-qa-token' };
      else if (pathname.endsWith('/auth/me')) data = { _id: 'qa', employeeCode: 'QA', fullName: 'Visual QA', email: 'qa@example.test', role: 'CEO', companyId: 'qa', isActive: true };
      else if (pathname.endsWith('/recruitment/public/jobs')) data = mockJobs;
      else if (pathname.endsWith('/recruitment/public/locations')) data = [];
      else if (pathname.endsWith('/recruitment/public/content')) data = { companyName: 'Visual QA', brand: { logoUrl: '', accentColor: '#635BFF' }, hero: { kicker: '', title: '', description: '', imageUrl: '' }, departmentHighlights: [], officeTour: [], mediaGallery: [], newsArticles: [] };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data }) });
    });
    await fallbackPage.goto(`${previewUrl}/careers`, { waitUntil: 'domcontentloaded' });
    const cultureGallery = fallbackPage.locator('[data-ui="careers-gallery"]');
    await cultureGallery.waitFor({ state: 'visible', timeout: 15000 });
    await fallbackPage.getByRole('button', { name: 'Hoạt động và văn hóa', exact: true }).click();
    const cultureImages = cultureGallery.locator('img');
    if (await cultureImages.count() !== 6 || await cultureGallery.getByText('Ảnh concept AI').count() !== 6) throw new Error('ART03 fallback gallery should show six labeled culture photos.');
    if (viewport.width === 390) await cultureGallery.screenshot({ path: path.join(outputDir, 'art03-culture-mobile.png') });
    const expandCulture = fallbackPage.getByRole('button', { name: 'Xem thêm 24 minh họa' });
    await expandCulture.click();
    const collapseCulture = fallbackPage.getByRole('button', { name: 'Thu gọn minh họa' });
    if (await cultureImages.count() !== 30 || await cultureGallery.getByText('Ảnh concept AI').count() !== 14 || await cultureGallery.getByText('Minh họa vector · concept').count() !== 16 || await collapseCulture.getAttribute('aria-expanded') !== 'true') throw new Error('Expanding ART03 did not show all 16 labeled vector concepts.');
    await cultureImages.evaluateAll((images) => images.forEach((image) => { image.loading = 'eager'; }));
    await fallbackPage.waitForFunction(() => [...document.querySelectorAll('[data-ui="careers-gallery"] img')].every((image) => image.complete && image.naturalWidth > 0), undefined, { timeout: 10000 });
    const cultureState = await cultureImages.evaluateAll((images) => images.map(({ alt, naturalWidth }) => ({ alt, naturalWidth })));
    const cultureLayout = await fallbackPage.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
    if (cultureLayout.document > viewport.width || cultureState.some((item) => !item.alt || item.naturalWidth === 0)) throw new Error(`ART03 culture fallback failed: ${JSON.stringify({ cultureLayout, cultureState })}`);
    if (cultureState.length !== 30 || cultureLayout.document > viewport.width) throw new Error('Expanded ART03 collection did not stay responsive.');
    await collapseCulture.click();
    if (await cultureImages.count() !== 6) throw new Error('ART03 collection did not collapse back to six illustrations.');
    console.log(`${viewport.width}px culture fallback: expand/collapse exposes 14 AI photos and 16 labeled vectors, all load and fit the viewport.`);
    await fallbackPage.close();
  }

  const cmsPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  cmsPage.on('pageerror', (error) => runtimeErrors.push(error.message));
  await cmsPage.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const pathname = url.pathname;
    const method = route.request().method();
    let data = [];
    if (pathname.endsWith('/auth/refresh')) data = { accessToken: 'career-media-qa-token' };
    else if (pathname.endsWith('/auth/me')) data = { _id: 'qa', employeeCode: 'QA', fullName: 'Visual QA', email: 'qa@example.test', role: 'CEO', companyId: 'qa', isActive: true };
    else if (pathname.endsWith('/companies/career-content') && method === 'GET') data = cmsContent;
    else if (pathname.endsWith('/companies/career-content') && method === 'PUT') { data = JSON.parse(route.request().postData() || '{}'); cmsSavedPayload = data; }
    else if (pathname.endsWith('/companies/assets') && method === 'POST') data = { url: '/images/careers/team-concept.jpg', assetRole: 'team' };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data }) });
  });
  await cmsPage.goto(`${previewUrl}/recruitment-cms`, { waitUntil: 'domcontentloaded' });
  await cmsPage.getByRole('heading', { name: 'Vũ trụ sản phẩm' }).waitFor({ state: 'visible', timeout: 15000 });
  await cmsPage.getByRole('heading', { name: 'Nhận diện thương hiệu Careers' }).waitFor({ state: 'visible' });
  await cmsPage.getByLabel('Mã màu nhấn thương hiệu').fill('#0B6E69');
  if (await cmsPage.getByLabel('Mã màu nhấn thương hiệu').inputValue() !== '#0B6E69') throw new Error('The Careers brand color is not editable in CMS.');
  await cmsPage.getByRole('heading', { name: 'Thư viện ảnh Careers' }).waitFor({ state: 'visible', timeout: 15000 });
  const heroSection = cmsPage.locator('[aria-labelledby="career-content-heading"]');
  await heroSection.getByRole('textbox', { name: 'Ảnh đội ngũ / ảnh bìa Careers' }).fill('/images/careers/team-concept.jpg');
  if (!await heroSection.getByRole('checkbox', { name: 'Đã được doanh nghiệp duyệt công khai' }).isDisabled()) throw new Error('The Careers hero can approve a bundled concept as company photography.');
  const officeTourSection = cmsPage.locator('[aria-labelledby="tour-heading"]');
  await officeTourSection.getByRole('button', { name: 'Thêm điểm' }).click();
  const officeStop = officeTourSection.locator('fieldset').first();
  await officeStop.getByLabel('Tên điểm').fill('Văn phòng concept QA');
  await officeStop.locator('input[placeholder^="/images/"]').fill('/images/careers/office-concept.webp');
  if (!await officeStop.getByRole('checkbox').isDisabled()) throw new Error('An office-tour concept can be approved as a real company location.');
  await cmsPage.getByRole('button', { name: 'Thêm đội ngũ' }).click();
  const firstMediaCard = cmsPage.locator('[aria-labelledby="media-gallery-heading"] fieldset').first();
  await firstMediaCard.locator('select').nth(1).selectOption('COMPANY');
  await firstMediaCard.getByText('Chọn concept có sẵn từ thư viện V1.6').click();
  await firstMediaCard.getByRole('button', { name: /Ảnh stock concept · nhóm sáu đồng nghiệp · Ngital \/ Unsplash/ }).click();
  if (await firstMediaCard.locator('select').nth(1).inputValue() !== 'CONCEPT' || await firstMediaCard.locator('input[placeholder^="/images/"]').inputValue() !== '/images/careers/stock-v1-6/team-six-colleagues.webp') {
    throw new Error('Selecting a stock team concept did not save its local image path and mark its source as concept.');
  }
  if (!await firstMediaCard.locator('select').nth(1).locator('option[value="COMPANY"]').isDisabled()) throw new Error('A bundled concept asset can still be labeled as an actual company photo in the CMS.');
  await cmsPage.getByLabel('Tiêu đề ảnh').fill('Đội ngũ sản phẩm');
  await cmsPage.getByLabel('Mô tả ảnh cho trình đọc màn hình').fill('Đồng nghiệp cùng trao đổi quanh bản mẫu sản phẩm');
  await cmsPage.locator('[aria-labelledby="media-gallery-heading"] input[type="file"]').setInputFiles({ name: 'team.jpg', mimeType: 'image/jpeg', buffer: Buffer.from([0xff, 0xd8, 0xff, 0xdb]) });
  await cmsPage.getByLabel('Được doanh nghiệp duyệt công khai', { exact: true }).check();
  await cmsPage.getByRole('button', { name: 'Thêm không gian làm việc' }).click();
  await cmsPage.getByRole('button', { name: 'Di chuyển ảnh 2 lên' }).click();
  const visualOrder = await cmsPage.locator('[aria-labelledby="media-gallery-heading"] legend').allTextContents();
  if (!visualOrder[0]?.includes('Không gian làm việc') || !visualOrder[1]?.includes('Đội ngũ')) throw new Error(`Media reorder did not update the displayed order: ${JSON.stringify(visualOrder)}`);
  await cmsPage.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await cmsPage.getByRole('status').filter({ hasText: 'Đã lưu nội dung' }).waitFor({ state: 'visible', timeout: 10000 });
  if (cmsSavedPayload?.brandAccentColor !== '#0B6E69') throw new Error('The Careers brand identity was not included in the CMS save payload.');
  const savedMedia = await cmsPage.evaluate(() => ({ cards: document.querySelectorAll('[aria-labelledby="media-gallery-heading"] fieldset').length, overflow: document.documentElement.scrollWidth > innerWidth }));
  if (savedMedia.cards !== 2 || savedMedia.overflow) throw new Error(`CMS media library failed: ${JSON.stringify(savedMedia)}`);
  const savedTeamImage = cmsSavedPayload?.mediaGallery?.find((item) => item.category === 'TEAM');
  if (cmsSavedPayload?.mediaGallery?.[0]?.category !== 'OFFICE' || cmsSavedPayload.mediaGallery[0].order !== 0 || savedTeamImage?.order !== 1 || savedTeamImage?.imageUrl !== '/images/careers/team-concept.jpg' || !savedTeamImage.approvedForPublic || savedTeamImage.source !== 'CONCEPT') throw new Error(`CMS did not save image order/source/approval: ${JSON.stringify(cmsSavedPayload?.mediaGallery)}`);
  await cmsPage.getByRole('button', { name: 'Thêm sản phẩm' }).click();
  const productCard = cmsPage.locator('[aria-labelledby="products-heading"] fieldset').first();
  await productCard.getByLabel('Tên sản phẩm').fill('PeopleInsight Suite');
  await productCard.getByLabel('Nhóm sản phẩm').fill('Nền tảng HRTech');
  await productCard.getByLabel('Mô tả', { exact: true }).fill('Bộ công cụ quản trị nhân sự cho doanh nghiệp.');
  await productCard.locator('input[placeholder^="/images/"]').fill('/images/careers/product-mockup.jpg');
  await productCard.getByLabel('Đội ngũ phát triển').fill('Studio QA');
  await productCard.getByLabel('Công nghệ').fill('React, Express');
  await productCard.getByLabel('Video giới thiệu').fill('https://example.test/draft.mp4');
  const approval = productCard.getByLabel('Đã có quyền công khai video này');
  await approval.check();
  await productCard.getByLabel('Video giới thiệu').fill('https://example.test/demo.mp4');
  if (await approval.isChecked()) throw Error('Stale video approval');
  await approval.check();
  await productCard.getByLabel('Xuất bản').check();
  if (await productCard.getByLabel('Nguồn hình').inputValue() !== 'CONCEPT' || !await productCard.getByLabel('Nguồn hình').isDisabled()) throw new Error('A bundled product mockup was not protected as a concept asset.');
  await cmsPage.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await cmsPage.getByRole('status').filter({ hasText: 'Đã lưu nội dung' }).waitFor({ state: 'visible', timeout: 10000 });
  const savedProduct = cmsSavedPayload?.products?.[0];
  if (!savedProduct?.videoApproved || savedProduct.videoUrl !== publicProduct.videoUrl || savedProduct.technologies.join() !== 'React,Express' || savedProduct.teamName !== 'Studio QA') throw Error('Product metadata did not persist');
  if (savedProduct?.title !== 'PeopleInsight Suite' || savedProduct.status !== 'PUBLISHED' || savedProduct.source !== 'CONCEPT' || savedProduct.imageUrl !== '/images/careers/product-mockup.jpg' || savedProduct.order !== 0) throw new Error(`CMS did not save the ordered product showcase with its concept provenance: ${JSON.stringify(cmsSavedPayload?.products)}`);
  console.log('390px Careers CMS: create/upload/approve/save flow passed with no overflow or runtime errors.');
  await cmsPage.close();

  for (const viewport of [{ width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    const responsiveCms = await browser.newPage({ viewport });
    responsiveCms.on('pageerror', (error) => runtimeErrors.push(error.message));
    await responsiveCms.route('**/api/**', async (route) => {
      const pathname = new URL(route.request().url()).pathname;
      const data = pathname.endsWith('/auth/refresh')
        ? { accessToken: 'career-media-responsive-token' }
        : pathname.endsWith('/auth/me')
          ? { _id: 'qa', employeeCode: 'QA', fullName: 'Visual QA', email: 'qa@example.test', role: 'CEO', companyId: 'qa', isActive: true }
          : pathname.endsWith('/companies/career-content') ? cmsContent : [];
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data }) });
    });
    await responsiveCms.goto(`${previewUrl}/recruitment-cms`, { waitUntil: 'domcontentloaded' });
    await responsiveCms.getByRole('heading', { name: 'Thư viện ảnh Careers' }).waitFor({ state: 'visible', timeout: 15000 });
    const cmsLayout = await responsiveCms.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth, section: Math.ceil(document.querySelector('[aria-labelledby="media-gallery-heading"]')?.getBoundingClientRect().width || 0) }));
    if (cmsLayout.document > viewport.width || cmsLayout.section > viewport.width) throw new Error(`CMS responsive layout failed: ${JSON.stringify(cmsLayout)}`);
    if (viewport.width === 1440) await responsiveCms.locator('[aria-labelledby="media-gallery-heading"]').screenshot({ path: path.join(outputDir, 'careers-cms-gallery-desktop.png') });
    console.log(`${viewport.width}px Careers CMS: gallery form fits the viewport.`);
    await responsiveCms.close();
  }

  if (runtimeErrors.length) throw new Error(`Runtime errors: ${runtimeErrors.join('; ')}`);
} finally {
  await browser.close();
  preview.kill();
}
