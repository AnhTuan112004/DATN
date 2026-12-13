import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previewUrl = 'http://127.0.0.1:4175';
const preview = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', '4175', '--strictPort'], {
  cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true,
});
const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox', '--disable-gpu', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const application = {
  candidateId: 'qa-candidate', jobId: 'qa-job', jobTitle: 'Chuyên viên phân tích dữ liệu', jobStatus: 'OPEN',
  fullName: 'Ứng viên QA', email: 'candidate@example.test', phone: '0900000000', cvUrl: '', skills: ['SQL'],
  summary: 'Hồ sơ kiểm tra giao diện.', portfolioUrl: '', experience: [
    { organization: 'Công ty Một', title: 'Chuyên viên dữ liệu', startDate: '2022', endDate: '2024', description: 'Phân tích báo cáo.' },
    { organization: 'Công ty Hai', title: 'Thực tập sinh', startDate: '2021', endDate: '2022', description: 'Hỗ trợ dữ liệu.' },
  ], projects: [
    { name: 'Dự án Một', description: 'Bảng điều khiển.', url: 'https://example.test/one' },
    { name: 'Dự án Hai', description: 'Báo cáo.', url: 'https://example.test/two' },
  ], portfolioLinks: [
    { label: 'GitHub', type: 'GITHUB', url: 'https://github.com/example' },
    { label: 'Video giới thiệu', type: 'VIDEO', url: 'https://video.example.test/demo' },
  ], status: 'INTERVIEW', appliedAt: '2026-11-01T00:00:00.000Z', statusHistory: [
    { status: 'APPLIED', changedAt: '2026-11-01T00:00:00.000Z' },
    { status: 'SCREENED', changedAt: '2026-11-03T00:00:00.000Z' },
    { status: 'INTERVIEW', changedAt: '2026-11-05T00:00:00.000Z' },
  ], interviewDetails: {
    interviewDate: '2026-12-15', interviewTime: '09:30 AM',
    publicInterviewer: 'Trưởng nhóm sản phẩm',
    interviewType: 'Trực tuyến qua Google Meet', notes: 'Mang CV, portfolio\r\nBEGIN:VEVENT',
    interviewLocation: 'https://meet.google.com/abc-defg-hij',
  },
  response: { status: 'PENDING', respondedAt: null, message: '' },
};
const closedApplication = {
  ...application, candidateId: 'qa-candidate-closed', jobId: 'qa-job-closed',
  jobTitle: 'Chuyên viên kiểm thử', status: 'REJECTED', statusHistory: [
    { status: 'APPLIED', changedAt: '2026-11-01T00:00:00.000Z' },
    { status: 'REJECTED', changedAt: '2026-11-08T00:00:00.000Z' },
  ], interviewDetails: null,
};
const runtimeErrors = [];

try {
  let ready = false;
  for (let attempt = 0; attempt < 75 && !ready; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview could not start on port 4175.');
    try { ready = (await fetch(previewUrl)).ok; } catch { await new Promise((resolve) => setTimeout(resolve, 200)); }
  }
  if (!ready) throw new Error('Timed out waiting for production preview.');

  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    const page = await browser.newPage({ viewport });
    await page.addInitScript(() => {
      const mediaDevices = navigator.mediaDevices;
      const originalGetUserMedia = mediaDevices?.getUserMedia?.bind(mediaDevices);
      window.__mediaRequestCount = 0;
      if (mediaDevices && originalGetUserMedia) mediaDevices.getUserMedia = (...args) => {
        window.__mediaRequestCount += 1;
        return originalGetUserMedia(...args);
      };
    });
    page.on('pageerror', (error) => runtimeErrors.push(error.message));
    await page.route('**/api/recruitment/public/portal/applications', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [application, closedApplication] }) });
    });
    await page.goto(`${previewUrl}/candidate-portal`, { waitUntil: 'domcontentloaded' });
    const card = page.getByRole('article', { name: application.jobTitle });
    await card.waitFor({ state: 'visible', timeout: 15000 });
    const progress = card.getByRole('list', { name: 'Tiến độ tuyển dụng: Mời phỏng vấn' });
    const currentStage = await progress.locator('[aria-current="step"]').textContent();
    if (!currentStage?.includes('Phỏng vấn') || !currentStage.includes('Trạng thái hiện tại')) throw new Error('Candidate Portal did not identify the current interview stage to assistive technology.');
    const closedCard = page.getByRole('article', { name: closedApplication.jobTitle });
    await closedCard.getByRole('status').filter({ hasText: 'Hồ sơ đã kết thúc ở trạng thái hiện tại' }).waitFor({ state: 'visible' });
    if (await closedCard.locator('ol[aria-label^="Tiến độ tuyển dụng"]').count()) throw new Error('Rejected application was displayed as an active hiring process.');
    if (await card.getByRole('region', { name: 'Lịch sử cập nhật hồ sơ' }).getByRole('listitem').count() !== 3) throw new Error('Candidate Portal did not show the three recorded dated status events.');
    if (await closedCard.getByRole('region', { name: 'Lịch sử cập nhật hồ sơ' }).getByRole('listitem').count() !== 2) throw new Error('Rejected application status history was not preserved as recorded.');
    await card.getByRole('button', { name: 'Cập nhật Career Passport' }).click();
    await card.getByRole('link', { name: /GitHub/ }).waitFor({ state: 'visible' });
    if (await card.getByRole('textbox', { name: 'T\u00ean portfolio 1' }).count() !== 1) throw new Error('Career Passport did not expose the first portfolio link field.');
    if (await card.getByRole('textbox', { name: 'URL portfolio 2 (HTTPS)' }).count() !== 1) throw new Error('Career Passport did not expose the second portfolio URL field.');
    const [calendarDownload] = await Promise.all([
      page.waitForEvent('download'),
      card.getByRole('button', { name: 'Thêm vào lịch (.ics)' }).click(),
    ]);
    const calendarText = await fs.readFile(await calendarDownload.path(), 'utf8');
    if (!calendarText.includes('DTSTART:20261215T023000Z') || !calendarText.includes('DTEND:20261215T033000Z')) throw new Error('Interview calendar did not convert Vietnam local time into UTC correctly.');
    const unfoldedCalendar = calendarText.replace(/\r\n[ \t]/g, '');
    await card.getByText('Trưởng nhóm sản phẩm', { exact: true }).waitFor();
    await card.getByRole('region', { name: 'Chuẩn bị phỏng vấn' }).getByText(/Kiểm tra kết nối/).waitFor();
    if (unfoldedCalendar.split('Người phỏng vấn: Trưởng nhóm sản phẩm').length !== 2) throw new Error('Calendar must include exactly one public interviewer.');
    if (!unfoldedCalendar.includes('Ghi chú: Mang CV\\, portfolio\\nBEGIN:VEVENT') || (unfoldedCalendar.match(/^BEGIN:VEVENT$/gm) || []).length !== 1) throw new Error('Interview calendar did not escape comma/newline content safely.');
    if (calendarText.split('\r\n').some((line) => Buffer.byteLength(line, 'utf8') > 75)) throw new Error('Interview calendar lines exceed the RFC 5545 folding limit.');
    const joinCall = card.getByRole('link', { name: 'Tham gia cuộc gọi' });
    if (await joinCall.getAttribute('href') !== 'https://meet.google.com/abc-defg-hij' || !((await joinCall.getAttribute('rel')) || '').includes('noopener')) throw new Error('Candidate meeting link was not restricted to a safe external HTTPS link.');
    if (await page.evaluate(() => window.__mediaRequestCount) !== 0) throw new Error('Candidate Portal requested camera/microphone permission before the candidate acted.');
    await card.getByRole('button', { name: 'Kiểm tra camera' }).click();
    await card.getByLabel('Xem trước camera trên thiết bị').waitFor({ state: 'visible', timeout: 10000 });
    if (await page.evaluate(() => window.__mediaRequestCount) !== 1) throw new Error('Camera check did not make exactly one user-triggered device request.');
    await card.getByRole('button', { name: 'Dừng', exact: true }).click();
    await card.getByRole('button', { name: 'Kiểm tra microphone' }).click();
    await card.getByRole('progressbar', { name: 'Mức âm thanh đầu vào' }).waitFor({ state: 'visible', timeout: 10000 });
    if (await page.evaluate(() => window.__mediaRequestCount) !== 2) throw new Error('Microphone check did not request the device only after user action.');
    await card.getByRole('button', { name: 'Dừng kiểm tra' }).click();
    for (const name of ['Chức danh, kinh nghiệm 1', 'Chức danh, kinh nghiệm 2', 'Tổ chức, kinh nghiệm 1', 'Mô tả, kinh nghiệm 2', 'Tên dự án 1', 'Tên dự án 2', 'Liên kết dự án 2 (HTTPS)']) {
      if (await page.getByRole('textbox', { name, exact: true }).count() !== 1) throw new Error(`Expected one uniquely named field: ${name}`);
    }
    for (const name of ['X\u00f3a kinh nghi\u1ec7m 1', 'X\u00f3a kinh nghi\u1ec7m 2', 'X\u00f3a d\u1ef1 \u00e1n 1', 'X\u00f3a d\u1ef1 \u00e1n 2']) {
      if (await card.getByRole('button', { name, exact: true }).count() !== 1) throw new Error(`Expected one delete action: ${name}`);
    }
    const experienceDelete = card.getByRole('button', { name: '\u0058\u00f3a kinh nghi\u1ec7m 1', exact: true });
    await experienceDelete.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Ch\u1ee9c danh, kinh nghi\u1ec7m 1');
    await card.getByRole('button', { name: '\u0058\u00f3a kinh nghi\u1ec7m 1', exact: true }).click();
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Th\u00eam kinh nghi\u1ec7m');
    const projectDelete = card.getByRole('button', { name: '\u0058\u00f3a d\u1ef1 \u00e1n 1', exact: true });
    await projectDelete.focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'T\u00ean d\u1ef1 \u00e1n 1');
    await card.getByRole('button', { name: '\u0058\u00f3a d\u1ef1 \u00e1n 1', exact: true }).click();
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Th\u00eam d\u1ef1 \u00e1n');
    const layout = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
    if (layout.document > viewport.width) throw new Error(`Candidate Portal overflows at ${viewport.width}px: ${JSON.stringify(layout)}`);
    console.log(`${viewport.width}px Candidate Portal: application card has an accessible name, repeated Career Passport fields are unique, no horizontal overflow.`);
    await page.close();
  }
  if (runtimeErrors.length) throw new Error(`Browser runtime errors: ${runtimeErrors.join('; ')}`);
  console.log('Candidate Portal accessibility QA PASS.');
} finally {
  await browser.close();
  preview.kill();
}
