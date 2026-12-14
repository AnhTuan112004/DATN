import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previewUrl = 'http://127.0.0.1:4174';
const outputDir = path.join(root, '.taste-skill', 'clean-brand-qa');
fs.mkdirSync(outputDir, { recursive: true });
const preview = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', '4174', '--strictPort'], { cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true });
const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox', '--disable-gpu'] });
const qaNotifications = [
  { _id: 'notice-important', companyId: 'qa', userId: 'qa', title: 'Yêu cầu cần xem lại', message: 'Một nội dung mẫu chờ bạn xử lý.', type: 'LEAVE_REQUEST', isRead: false, isImportant: false, createdAt: '2026-12-13T08:00:00.000Z' },
  { _id: 'notice-system', companyId: 'qa', userId: 'qa', title: 'Cập nhật hệ thống', message: 'PeopleInsight có thông tin mới.', type: 'SYSTEM', isRead: true, isImportant: true, createdAt: '2026-12-13T07:00:00.000Z' },
];
let importantRequest;
let snoozeRequest;
let learningRequest;

try {
  let ready = false;
  for (let attempt = 0; attempt < 75 && !ready; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview could not start on port 4174.');
    try { ready = (await fetch(previewUrl)).ok; } catch { await new Promise((resolve) => setTimeout(resolve, 200)); }
  }
  if (!ready) throw new Error('Timed out waiting for the production preview.');

  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    for (const routeName of ['login', 'dashboard']) {
      if (routeName === 'dashboard') {
        qaNotifications[0].isImportant = false;
        importantRequest = undefined;
        snoozeRequest = undefined;
        learningRequest = undefined;
      }
      const page = await browser.newPage({ viewport });
      const runtimeErrors = [];
      page.on('pageerror', (error) => runtimeErrors.push(`${error.message} ${error.stack || ''}`));
      page.on('console', (message) => { if (message.type() === 'error' && !message.text().includes('Failed to load resource')) runtimeErrors.push(`console: ${message.text()}`); });
      await page.route('**/api/**', async (route) => {
        const requestUrl = new URL(route.request().url());
        const pathname = requestUrl.pathname; if(routeName==='login' && pathname.endsWith('/auth/refresh'))return route.fulfill({status:401,json:{success:false}});
        const method = route.request().method();
        if (pathname.endsWith('/users') && method === 'GET' && requestUrl.searchParams.has('search')) {
          const query = requestUrl.searchParams.get('search');
          if (query === 'al') await new Promise((resolve) => setTimeout(resolve, 700));
          const user = query === 'al'
            ? { _id: 'qa-stale-user', fullName: 'Alpha Stale Result', employeeCode: 'STALE-01', email: 'stale@example.test', role: 'EMPLOYEE', departmentId: { name: 'QA' } }
            : { _id: 'qa-current-user', fullName: 'Zoe Current Result', employeeCode: 'CURRENT-01', email: 'current@example.test', role: 'EMPLOYEE', departmentId: { name: 'QA' } };
          await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, users: [user], pagination: { page: 1, limit: 5, total: 1, totalPages: 1 } }) });
          return;
        }
        if (pathname.endsWith('/notifications') && method === 'GET') {
          const body = { success: true, data: qaNotifications, unreadCount: qaNotifications.filter((item) => !item.isRead).length, pagination: { page: 1, limit: 15, total: qaNotifications.length, totalPages: 1 } };
          await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
          return;
        }
        if (pathname.endsWith('/notifications/notice-important/important') && method === 'PATCH') {
          importantRequest = JSON.parse(route.request().postData() || '{}');
          qaNotifications[0].isImportant = importantRequest.isImportant;
          await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: qaNotifications[0] }) });
          return;
        }
        if (pathname.endsWith('/notifications/notice-important/snooze') && method === 'PATCH') {
          snoozeRequest = JSON.parse(route.request().postData() || '{}');
          await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { ...qaNotifications[0], isRead: true, remindAt: snoozeRequest.remindAt }, unreadCount: 0 }) });
          return;
        }
        if (pathname.endsWith('/companies/employee-hub/learning-progress') && method === 'PATCH') {
          learningRequest = JSON.parse(route.request().postData() || '{}');
          await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: learningRequest }) });
          return;
        }
        const data = pathname.endsWith('/auth/refresh')
          ? { accessToken: 'brand-qa-token' }
          : pathname.endsWith('/auth/me')
            ? { _id: 'qa', employeeCode: 'QA', fullName: 'Visual QA', email: 'qa@example.test', role: 'CEO', companyId: 'qa', isActive: true }
            : pathname.endsWith('/leave-requests')
              ? { success: true, items: [], pagination: { page: 1, limit: 5, total: 0, totalPages: 1 } }
              : pathname.endsWith('/users')
                ? { success: true, users: [], pagination: { page: 1, limit: 1, total: 3, totalPages: 3 }, stats: { totalEmployees: 3, activeCount: 3, leadershipCount: 1, unassignedDeptCount: 0 } }
              : pathname.endsWith('/notifications')
                ? { success: true, data: [], unreadCount: 0, pagination: { page: 1, limit: 5, total: 0, totalPages: 1 } }
              : pathname.endsWith('/companies/employee-hub')
                ? { companyName: 'Visual QA', newsArticles: [], holidays: [], events: [], onboardingGuides: [], learningPaths: [{ id: 'learning-start', title: 'Hội nhập PeopleInsight', description: 'Bắt đầu với nội dung nền tảng.', category: 'Hội nhập', items: [{ id: 'security-basics', title: 'Bảo mật tài khoản', description: 'Các nguyên tắc cơ bản.', url: 'https://example.test/security', durationMinutes: 15, completed: false }] }], celebrations: [], surveys: [] }
              : pathname.endsWith('/attendance/company-today')
                ? { date: '2026-12-13', activeEmployees: 3, checkedIn: 2, checkedOut: 1, late: 1, withoutCheckInRecord: 1 }
              : pathname.endsWith('/analytics/attrition-risk')
                ? { summary: { totalEmployees: 3, highRiskCount: 1, highRiskPercentage: 33.3, mediumRiskCount: 1, mediumRiskPercentage: 33.3, lowRiskCount: 1, lowRiskPercentage: 33.3, averageRiskScore: 48 }, disclaimer: 'Dữ liệu dự báo chỉ mang tính định hướng, tuân thủ Điều 8 BLLĐ.' }
              : pathname.includes('/payrolls/period/')
                ? { success: true, data: [], summary: { totalGross: 45000000, totalNet: 40000000, totalPit: 1000000, totalInsurance: 4000000, isLocked: true } }
                : [];
        const body = pathname.endsWith('/leave-requests') || pathname.endsWith('/users') || pathname.endsWith('/notifications') || pathname.includes('/payrolls/period/') ? data : { success: true, data };
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
      });
      await page.goto(`${previewUrl}/${routeName}`, { waitUntil: 'domcontentloaded' });
      if (routeName === 'login') {
        await page.getByRole('heading', { name: 'Thấu hiểu con người' }).waitFor({ state: 'visible', timeout: 15000 });
        const forgotTrigger = page.getByRole('button', { name: 'Quên mật khẩu?' });
        await forgotTrigger.click();
        const forgotDialog = page.getByRole('dialog', { name: 'Quên Mật Khẩu' });
        await forgotDialog.waitFor({ state: 'visible' });
        await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Đóng cửa sổ khôi phục mật khẩu');
        await page.evaluate(() => (document.activeElement instanceof HTMLElement ? document.activeElement.blur() : undefined));
        await page.keyboard.press('Tab');
        if (!await forgotDialog.evaluate((dialog) => dialog.contains(document.activeElement))) throw new Error('Forgot password dialog did not pull keyboard focus back from outside content.');
        await page.keyboard.press('Escape');
        await forgotDialog.waitFor({ state: 'detached' });
        if (!await forgotTrigger.evaluate((button) => button === document.activeElement)) throw new Error('Forgot password dialog did not restore focus to its opener.');
        if (runtimeErrors.length) throw new Error(`Login dialog runtime errors at ${viewport.width}px: ${runtimeErrors.join('; ')}`);
        console.log(`${viewport.width}px login recovery dialog has an accessible name, traps external Tab, handles Escape and restores focus.`);
      } else {
        await page.getByRole('heading', { name: /Chào buổi/ }).waitFor({ state: 'visible', timeout: 15000 });
        await page.getByRole('heading', { name: 'Trung tâm điều hành' }).waitFor({ state: 'visible', timeout: 15000 });
        const completeLearning = page.getByRole('button', { name: 'Đánh dấu hoàn thành: Bảo mật tài khoản' });
        await completeLearning.click();
        for(let retry=0;retry<100 && !learningRequest;retry++) await page.waitForTimeout(50);
        if (learningRequest?.pathId !== 'learning-start' || learningRequest?.itemId !== 'security-basics' || learningRequest?.completed !== true) throw new Error('Learning completion did not call the self-scoped progress API.');
        await page.getByRole('button', { name: 'Bỏ đánh dấu hoàn thành: Bảo mật tài khoản' }).waitFor({ state: 'visible' });
        if (await page.getByRole('progressbar', { name: 'Tiến độ Hội nhập PeopleInsight' }).evaluate(element => element instanceof HTMLProgressElement && element.position === 1) !== true) throw new Error('Learning path progress did not update after completion.');
        const executiveCopy = await page.locator('[aria-labelledby="executive-center-title"]').innerText();
        if (!executiveCopy.includes('nguy cơ cao') || !executiveCopy.includes('45.000.000 đ')) throw new Error(`Executive center did not render the expected summary: ${executiveCopy}`);
        if (!executiveCopy.includes('đã khóa') || (await page.getByText('Kỳ lương đã khóa', { exact: true }).count()) !== 1) throw new Error('Dashboard payroll lock status does not match the company payroll summary.');
        const commandTrigger = page.getByRole('button', { name: 'Mở bảng lệnh' });
        if (viewport.width >= 1024) await commandTrigger.click();
        else await page.keyboard.press('Control+k');
        const commandDialog = page.getByRole('dialog', { name: 'Bảng lệnh PeopleInsight' });
        await commandDialog.waitFor({ state: 'visible' });
        const commandSearch = commandDialog.getByRole('textbox', { name: 'Tìm nhân viên hoặc lệnh' });
        await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Tìm nhân viên hoặc lệnh');
        const staleSearchRequest = page.waitForRequest((request) => {
          const requestUrl = new URL(request.url());
          return requestUrl.pathname.endsWith('/users') && requestUrl.searchParams.get('search') === 'al';
        });
        await commandSearch.fill('al');
        await staleSearchRequest;
        await commandSearch.fill('zo');
        await commandDialog.getByRole('button', { name: /Zoe Current Result/ }).waitFor({ state: 'visible', timeout: 5000 });
        await page.waitForTimeout(750);
        if (await commandDialog.getByText('Alpha Stale Result', { exact: true }).count()) throw new Error(`Command Palette let stale search results replace the current query at ${viewport.width}px.`);
        await commandSearch.evaluate((element) => element.blur());
        await page.keyboard.press('Tab');
        if (!await commandDialog.evaluate((dialog) => dialog.contains(document.activeElement))) throw new Error(`Command Palette allowed keyboard focus outside at ${viewport.width}px.`);
        await page.keyboard.press('Escape');
        await commandDialog.waitFor({ state: 'detached' });
        if (viewport.width >= 1024 && !await commandTrigger.evaluate((button) => button === document.activeElement)) throw new Error('Command Palette did not restore focus to its desktop trigger.');
        console.log(`${viewport.width}px Command Palette opens from shortcut/button, is named, traps focus and closes with Escape.`);
        await page.getByRole('button', { name: 'Mở trợ lý PeopleAI' }).click();
        await page.getByRole('region', { name: 'Trợ lý PeopleAI' }).waitFor({ state: 'visible' });
        await page.getByRole('log', { name: 'Tin nhắn PeopleAI' }).waitFor({ state: 'visible' });
        for (const name of ['Tạo cuộc trò chuyện mới', 'Đóng trợ lý PeopleAI', 'Chọn mô hình thông minh', 'Chọn mô hình siêu tốc']) {
          if ((await page.getByRole('button', { name }).count()) !== 1) throw new Error(`PeopleAI accessibility label missing: ${name}`);
        }
        await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Nhập câu hỏi cho PeopleAI');
        await page.keyboard.press('Escape');
        await page.getByRole('button', { name: 'Mở trợ lý PeopleAI' }).waitFor({ state: 'visible' });
        await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Mở trợ lý PeopleAI');
        await page.getByRole('button', { name: 'Mở thông báo' }).click();
        const notificationCenter = page.getByRole('region', { name: 'Trung tâm thông báo' });
        await notificationCenter.waitFor({ state: 'visible' });
        await notificationCenter.getByRole('button', { name: 'Quan trọng', exact: true }).click();
        if (await notificationCenter.locator('article').count() !== 1 || !await notificationCenter.getByText('Cập nhật hệ thống').isVisible()) throw new Error('Important notification filter did not isolate the starred item.');
        await notificationCenter.getByRole('button', { name: 'Tất cả', exact: true }).click();
        await notificationCenter.getByRole('button', { name: 'Quan trọng', exact: true }).click();
        const actionableNotice = notificationCenter.locator('article').filter({ hasText: 'Yêu cầu cần xem lại' });
        await actionableNotice.getByRole('button', { name: 'Đánh dấu quan trọng' }).click();
        for(let retry=0;retry<100 && !importantRequest;retry++) await page.waitForTimeout(50);
        if (importantRequest?.isImportant !== true) throw new Error('Mark-important action did not call the per-user API.');
        await actionableNotice.getByRole('button', { name: 'Nhắc lại thông báo sau' }).click();
        await notificationCenter.getByRole('button', { name: 'Nhắc sau 1 giờ' }).click();
        for(let retry=0;retry<100 && !snoozeRequest;retry++) await page.waitForTimeout(50);
        if (!snoozeRequest?.remindAt || new Date(snoozeRequest.remindAt).getTime() < Date.now() + 59 * 60_000) throw new Error('Snooze action did not request a one-hour reminder.');
        await notificationCenter.getByText('Yêu cầu cần xem lại').waitFor({ state: 'detached', timeout: 3000 }).catch(() => {});
        if (await notificationCenter.getByText('Yêu cầu cần xem lại').count()) throw new Error('Snoozed notification remained in the inbox before its reminder time.');
      }
      const result = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, neonBlurCount: document.querySelectorAll('.blur-3xl').length, wallpaper: !!document.querySelector('svg circle[cx="900"][cy="310"]'), orb: !!document.querySelector('[data-ui="peopleai-orb"]') }));
      if (result.document > viewport.width || result.neonBlurCount > 0 || (routeName === 'login' && (!result.wallpaper || !result.orb))) throw new Error(`${routeName} ${viewport.width}px visual QA failed: ${JSON.stringify(result)}`);
      if (routeName === 'dashboard' && (await page.getByText('Không thể hiển thị nội dung trang này').count()) > 0) throw new Error(`Dashboard ${viewport.width}px rendered the application error boundary: ${(await page.locator('body').innerText()).slice(0, 500)} ${runtimeErrors.join('; ')}`);
      if (runtimeErrors.length) throw new Error(`${routeName} runtime errors: ${runtimeErrors.join('; ')}`);
      await page.screenshot({ path: path.join(outputDir, `${routeName}-${viewport.width}.png`), fullPage: true });
      console.log(`${routeName} ${viewport.width}px: no overflow, brand elements render, no neon blur or runtime error.`);
      await page.close();
    }
  }
} finally {
  await browser.close();
  preview.kill();
}
