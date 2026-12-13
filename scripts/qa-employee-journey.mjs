import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 4184;
const url = `http://127.0.0.1:${port}`;
const preview = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
  cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true,
});
let browser;

try {
  let ready = false;
  for (let attempt = 0; attempt < 60 && !ready; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview could not start.');
    try { ready = (await fetch(url)).ok; } catch { await new Promise((resolve) => setTimeout(resolve, 250)); }
  }
  if (!ready) throw new Error('Timed out waiting for the production preview.');

  browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const employee = {
    _id: 'qa-employee-1', companyId: 'qa-company', employeeCode: 'QA-001', fullName: 'Linh QA', email: 'linh@example.test', phone: '0900000000',
    role: 'EMPLOYEE', hireDate: '2023-01-01T00:00:00.000Z', isActive: true, departmentId: { _id: 'dept-product', name: 'Sản phẩm', code: 'PROD' },
    managerId: null, totalWorkingYears: 4, numCompaniesWorked: 2,
    contracts: [
      { _id: 'contract-probation', contractNumber: 'SECRET-1', contractType: 'PROBATION', effectiveFrom: '2023-01-01T00:00:00.000Z', signedDate: '2022-12-28T00:00:00.000Z', status: 'EXPIRED', baseSalary: 14000000, allowance: 0 },
      { _id: 'contract-current', contractNumber: 'SECRET-2', contractType: 'DEFINITE', effectiveFrom: '2023-04-01T00:00:00.000Z', signedDate: '2023-03-25T00:00:00.000Z', status: 'ACTIVE', baseSalary: 22000000, allowance: 1000000 },
    ],
  };
  const errors = [];
  for (const viewport of [{ width: 360, height: 800 }, { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    const page = await browser.newPage({ viewport });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/api/**', async (route) => {
      const pathname = new URL(route.request().url()).pathname;
      const data = pathname.endsWith('/auth/refresh')
        ? { success: true, data: { accessToken: 'employee-journey-qa-token' } }
        : pathname.endsWith('/auth/me')
          ? { success: true, data: { _id: 'qa-ceo', employeeCode: 'CEO-QA', fullName: 'CEO QA', email: 'ceo@example.test', role: 'CEO', companyId: 'qa-company', isActive: true } }
          : pathname.endsWith('/departments/list')
            ? { success: true, data: [] }
            : pathname.endsWith('/users')
              ? { success: true, users: [employee], pagination: { total: 1, page: 1, limit: 10, totalPages: 1 }, stats: { totalEmployees: 1, activeCount: 1, leadershipCount: 0, unassignedDeptCount: 0 } }
              : { success: true, data: [] };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(data) });
    });

    await page.goto(`${url}/users`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Hồ sơ nhân sự toàn doanh nghiệp' }).waitFor({ state: 'visible', timeout: 15000 });
    await page.getByRole('button', { name: /Xem hồ sơ/ }).click({ timeout: 7000 }).catch(async () => {
      throw new Error(`Employee row did not render at ${viewport.width}px: ${(await page.locator('body').innerText()).slice(0, 1600)}`);
    });
    const timeline = page.getByRole('region', { name: 'Hành trình tại doanh nghiệp' });
    await timeline.waitFor({ state: 'visible' });
    const text = await timeline.innerText();
    if (!text.includes('Bắt đầu làm việc') || !text.includes('Hợp đồng thử việc') || !text.includes('Hợp đồng xác định thời hạn') || !text.includes('Đang hiệu lực')) throw new Error(`Employment milestones are incomplete at ${viewport.width}px: ${text}`);
    if (text.includes('SECRET-') || text.includes('22.000.000') || !text.includes('Lịch sử thay đổi chức danh và phòng ban chưa có')) throw new Error(`The timeline exposed sensitive or unverified history at ${viewport.width}px.`);
    const layout = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
    if (layout.document > viewport.width) throw new Error(`Employee identity overflows at ${viewport.width}px: ${JSON.stringify(layout)}`);
    console.log(`${viewport.width}px employee identity QA PASS: hire and contract dates render, salary/contract numbers stay out, no horizontal overflow.`);
    await page.close();
  }
  if (errors.length) throw new Error(`Browser runtime errors: ${errors.join('; ')}`);
} finally {
  await browser?.close();
  preview.kill();
}
