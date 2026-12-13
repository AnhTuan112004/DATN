import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previewUrl = 'http://127.0.0.1:4175';
const preview = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', '4175', '--strictPort'], { cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true });
const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox', '--disable-gpu'] });

try {
  let ready = false;
  for (let attempt = 0; attempt < 75 && !ready; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview could not start on port 4175.');
    try { ready = (await fetch(previewUrl)).ok; } catch { await new Promise((resolve) => setTimeout(resolve, 200)); }
  }
  if (!ready) throw new Error('Timed out waiting for the production preview.');

  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
  const page = await browser.newPage({ viewport });
  const runtimeErrors = [];
  const faceApiRequests = [];
  page.on('pageerror', (error) => runtimeErrors.push(error.message));
  page.on('request', (request) => {
    if (request.url().includes('vendor-faceapi') || request.url().includes('FaceEnrollmentModal-')) faceApiRequests.push(request.url());
  });
  await page.route('**/api/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    const staff = { _id: 'qa-staff', employeeCode: 'QA001', fullName: 'Nhân sự QA', email: 'qa.staff@example.test', role: 'EMPLOYEE', isActive: true, leaveBalance: { annualRemaining: 12 } };
    const currentUser = { _id: 'qa-ceo', employeeCode: 'CEO001', fullName: 'CEO QA', email: 'ceo@example.test', role: 'CEO', companyId: 'qa-company', isActive: true };
    let body;
    if (pathname.endsWith('/auth/refresh')) body = { success: true, data: { accessToken: 'qa-token' } };
    else if (pathname.endsWith('/auth/me')) body = { success: true, data: currentUser };
    else if (pathname.endsWith('/users')) body = { success: true, users: [staff], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 }, stats: { totalEmployees: 1, activeCount: 1, leadershipCount: 0, unassignedDeptCount: 1 } };
    else if (pathname.includes('/face-status')) body = { success: true, data: { hasFaceRegistered: false, sampleCount: 0, vectorDimension: 128, consent: null } };
    else if (pathname.endsWith('/departments') || pathname.endsWith('/departments/list')) body = { success: true, data: [] };
    else body = { success: true, data: [] };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });

  await page.goto(`${previewUrl}/users`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Nhân sự QA', exact: true }).waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(500);
  if (faceApiRequests.length) throw new Error(`FaceAPI loaded before enrollment opened: ${faceApiRequests.join(', ')}`);
  console.log(`Users route ${viewport.width}px: FaceAPI and enrollment modal are not requested before the HR action.`);

  await page.getByRole('button', { name: 'Nhân sự QA', exact: true }).click();
  await page.getByRole('button', { name: /FaceID Sinh trắc/ }).click();
  await page.getByRole('button', { name: /Bắt đầu Lấy mẫu có HR giám sát/ }).click();
  await page.getByRole('heading', { name: /Đăng Ký Sinh Trắc Học Khuôn Mặt/ }).waitFor({ state: 'visible', timeout: 15000 });
  const enrollmentDialog = page.getByRole('dialog', { name: /Đăng Ký Sinh Trắc Học Khuôn Mặt/ });
  await enrollmentDialog.waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Đóng đăng ký FaceID');
  const enrollmentTrigger = page.getByRole('button', { name: /Bắt đầu Lấy mẫu có HR giám sát/ });
  await page.keyboard.press('Escape');
  await enrollmentDialog.waitFor({ state: 'detached' });
  if (!await enrollmentTrigger.evaluate((button) => button === document.activeElement)) throw new Error('FaceID enrollment dialog did not restore focus to its opener after Escape.');
  await page.waitForTimeout(300);
  if (!faceApiRequests.length) throw new Error('Opening the enrollment flow did not request the FaceAPI chunk.');
  if (runtimeErrors.length) throw new Error(`Runtime errors: ${runtimeErrors.join('; ')}`);
  console.log(`FaceID enrollment ${viewport.width}px: FaceAPI loads on demand and the consent screen renders without runtime errors.`);
  await page.close();
  }
} finally {
  await browser.close();
  preview.kill();
}
