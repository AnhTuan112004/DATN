import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previewUrl = 'http://127.0.0.1:4174';
const output = path.join(root, 'frontend', 'public', 'images', 'art-v1-6', 'hrtech-demo');
fs.mkdirSync(output, { recursive: true });
const pages = [
  ['01-dashboard', '/', 'Chào buổi'],
  ['02-people', '/users', 'Hồ sơ nhân sự'],
  ['03-organization', '/departments', 'Phòng ban'],
  ['04-attendance', '/attendance', 'Chấm công'],
  ['05-leave', '/leave-requests', 'Đơn từ'],
  ['06-payroll', '/payrolls', 'Bảng lương 2026'],
  ['07-people-analytics', '/retention', 'Dự báo thôi việc'],
  ['08-recruitment', '/recruitment', 'Tuyển dụng AI'],
  ['09-careers-cms', '/recruitment-cms', 'Recruitment CMS'],
  ['10-employee-hub-cms', '/employee-hub-cms', 'Employee Hub CMS'],
  ['11-settings', '/settings', 'Cấu hình Tham số Động (2026)'],
  ['12-knowledge', '/rag-knowledge', 'Kho Tri Thức & Nội Quy AI'],
  ['13-audit', '/audit-logs', 'Nhật Ký Kiểm Toán Hệ Thống'],
  ['14-design-system', '/design-system', 'Giao diện & tài nguyên'],
  ['15-careers-portal', '/careers', 'Thấu hiểu con người.'],
  ['16-candidate-passport', '/candidate-portal', 'Candidate Portal'],
];
const startAt = Math.max(0, Number(process.argv[2]) || 0);
const preview = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', '4174', '--strictPort'], {
  cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true,
});
const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox', '--disable-gpu'] });

const respond = (data) => ({ success: true, data });
const user = { _id: 'demo-ceo', employeeCode: 'DEMO-001', fullName: 'Minh Anh Demo', email: 'minhanh@example.test', role: 'CEO', companyId: 'demo-company', isActive: true };
const career = { companyName: 'PeopleInsight Demo', hero: { kicker: '', title: '', description: '', imageUrl: '' }, departmentHighlights: [], officeTour: [], newsArticles: [] };
const employeeHub = { companyName: 'PeopleInsight Demo', newsArticles: [], holidays: [], events: [], onboardingGuides: [], celebrations: [], surveys: [] };
const hubCms = { events: [], onboardingGuides: [], surveys: [], anonymousFeedback: [] };
const careerCms = { heroKicker: '', heroTitle: '', heroDescription: '', heroImageUrl: '', heroImageApprovedForPublic: false, departmentHighlights: [], officeTour: [], newsArticles: [] };
const workspace = { density: 'COMFORTABLE', visibleWidgets: [], widgetOrder: [], favoriteShortcuts: [] };

try {
  let ready = false;
  for (let attempt = 0; attempt < 75 && !ready; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview could not start on port 4174.');
    try { ready = (await fetch(previewUrl)).ok; } catch { await new Promise((resolve) => setTimeout(resolve, 200)); }
  }
  if (!ready) throw new Error('Timed out waiting for production preview.');

  const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 });
  page.on('pageerror', (error) => { throw error; });
  await page.route('**/socket.io/**', (route) => route.abort());
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const pathname = url.pathname;
    let body = respond([]);
    if (pathname.endsWith('/auth/refresh')) body = respond({ accessToken: 'synthetic-demo-access-token' });
    else if (pathname.endsWith('/auth/me')) body = respond(user);
    else if (pathname.endsWith('/users/me/workspace-preferences')) body = respond(workspace);
    else if (pathname.endsWith('/users/me/celebration-preferences')) body = respond({ dateOfBirth: '', showBirthdayInHub: false, showWorkAnniversaryInHub: false });
    else if (pathname.endsWith('/users')) body = { success: true, users: [], pagination: { total: 0, page: 1, limit: 25, totalPages: 1 }, stats: { totalEmployees: 0, activeCount: 0, leadershipCount: 0, unassignedDeptCount: 0 } };
    else if (pathname.endsWith('/attendance/today')) body = respond({ hasCheckIn: false, hasCheckOut: false, checkInTime: null, checkOutTime: null, workDurationMinutes: 0, method: null, isLate: false, status: null });
    else if (pathname.endsWith('/attendance/my-history')) body = respond([]);
    else if (pathname.endsWith('/leave-requests')) body = { success: true, items: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 1 } };
    else if (pathname.includes('/payrolls/period/')) body = { success: true, data: [], meta: { count: 0, isLocked: false } };
    else if (pathname.endsWith('/recruitment/jobs') || pathname.endsWith('/departments') || pathname.endsWith('/departments/list')) body = respond([]);
    else if (pathname.endsWith('/analytics/attrition-risk')) body = respond({ summary: { totalEmployees: 0, highRiskCount: 0, mediumRiskCount: 0, lowRiskCount: 0, highRiskPercentage: 0, mediumRiskPercentage: 0, lowRiskPercentage: 0, averageRiskScore: 0 }, topRiskEmployees: [], allEmployees: [], departmentBreakdown: [], featureImportance: [], disclaimer: 'Dữ liệu demo tổng hợp' });
    else if (pathname.endsWith('/companies/employee-hub')) body = respond(employeeHub);
    else if (pathname.endsWith('/companies/employee-hub/content')) body = respond(hubCms);
    else if (pathname.endsWith('/companies/career-content')) body = respond(careerCms);
    else if (pathname.endsWith('/companies/profile')) body = respond({ _id: 'demo-company', name: 'PeopleInsight Demo', code: 'DEMO' });
    else if (pathname.endsWith('/companies/settings')) body = respond({ name: 'PeopleInsight Demo', settings: {} });
    else if (pathname.endsWith('/companies/audit-logs')) body = respond({ items: [], pagination: { page: 1, limit: 25, total: 0, totalPages: 1 } });
    else if (pathname.endsWith('/recruitment/public/content')) body = respond(career);
    else if (pathname.endsWith('/recruitment/public')) body = respond([]);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });

  for (const [file, routePath, heading] of pages.slice(startAt)) {
    await page.goto(`${previewUrl}${routePath}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(700);
    const text = await page.locator('body').innerText();
    if (!text.includes(heading)) {
      const visibleText = text.replace(/\s+/g, ' ').slice(0, 400);
      throw new Error(`${routePath} did not render expected heading "${heading}"; got: ${visibleText}`);
    }
    const errors = await page.evaluate(() => document.querySelector('[data-error-boundary]')?.textContent || '');
    if (errors) throw new Error(`${routePath} rendered an error boundary: ${errors}`);
    await page.screenshot({ path: path.join(output, `${file}.png`), animations: 'disabled', caret: 'hide' });
    console.log(`Captured ${file}.png`);
  }
  console.log(`Created ${pages.length - startAt} product UI screenshots with synthetic demo responses at ${output}`);
} finally {
  await browser.close();
  preview.kill();
}
