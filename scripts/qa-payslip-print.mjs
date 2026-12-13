import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 4183;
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
  const record = {
    _id: 'qa-payroll-1', period: '2026-12', userId: { _id: 'qa-employee', fullName: 'Nhân viên QA', employeeCode: 'QA-001', email: 'qa@example.test', departmentId: { name: 'Sản phẩm' }, position: 'Chuyên viên' },
    grossIncome: 30000000, netSalary: 26000000, totalInsuranceEmployee: 3150000, personalIncomeTax: 850000,
    actualWorkingDays: 22, standardWorkingDays: 22, periodLockedAt: '2026-12-31T10:00:00.000Z',
    baseSalaryProrated: 25000000, mealAllowanceTotal: 1000000, allowanceTotal: 0, otPayTotal: 0,
    bhxhEmployee: 2400000, bhytEmployee: 450000, bhtnEmployee: 300000,
    taxableIncome: 29000000, assessableIncome: 10350000, personalDeductionAmount: 15500000, dependentDeductionAmount: 0,
  };
  const errors = [];
  for (const viewport of [{ width: 360, height: 800 }, { width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    const page = await browser.newPage({ viewport });
    let isLocked = true;
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/api/**', async (route) => {
      const pathname = new URL(route.request().url()).pathname;
      const method = route.request().method();
      let body = { success: true, data: [] };
      if (pathname.endsWith('/auth/refresh')) body = { success: true, data: { accessToken: 'payslip-print-qa-token' } };
      else if (pathname.endsWith('/auth/me')) body = { success: true, data: { _id: 'qa-hr', employeeCode: 'HR-QA', fullName: 'HR QA', email: 'hr@example.test', role: 'CEO', companyId: 'qa', isActive: true } };
      else if (pathname.includes('/payrolls/period/')) body = { success: true, data: [{ ...record, periodLockedAt: isLocked ? record.periodLockedAt : null }], summary: { totalGross: record.grossIncome, totalNet: record.netSalary, totalPit: record.personalIncomeTax, totalInsurance: record.totalInsuranceEmployee, isLocked } };
      else if (pathname.endsWith('/notifications')) body = { success: true, data: [], unreadCount: 0, pagination: { page: 1, limit: 15, total: 0, totalPages: 0 } };
      else if (pathname.endsWith('/auth/logout') && method === 'POST') body = { success: true };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    });

    await page.goto(`${url}/payroll`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: /Bảng lương/i }).waitFor({ state: 'visible', timeout: 15000 });
    const unlockTrigger = page.getByRole('button', { name: 'Mở Khóa Kỳ Lương' });
    await unlockTrigger.click();
    const unlockDialog = page.getByRole('dialog', { name: 'Mở Khóa Kỳ Lương Tháng 12/2026?' });
    await unlockDialog.waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.activeElement?.id === 'unlock-payroll-reason');
    await page.keyboard.press('Escape');
    await unlockDialog.waitFor({ state: 'hidden' });
    if (!await unlockTrigger.evaluate((button) => button === document.activeElement)) throw new Error(`Unlock payroll confirmation did not restore focus at ${viewport.width}px.`);

    isLocked = false;
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: /Bảng lương/i }).waitFor({ state: 'visible', timeout: 15000 });
    const lockTrigger = page.getByRole('button', { name: 'Khóa Kỳ Lương' });
    await lockTrigger.click();
    const lockDialog = page.getByRole('dialog', { name: 'Khóa Nguyên Tử Kỳ Lương?' });
    await lockDialog.waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await lockDialog.waitFor({ state: 'hidden' });
    if (!await lockTrigger.evaluate((button) => button === document.activeElement)) throw new Error(`Lock payroll confirmation did not restore focus at ${viewport.width}px.`);

    await page.getByRole('button', { name: viewport.width < 640 ? /Xem phiếu lương/i : 'Chi tiết' }).click();
    const dialog = page.locator('.payslip-print-root');
    await dialog.waitFor({ state: 'visible', timeout: 6000 }).catch(async () => {
      throw new Error(`Payslip modal did not open at ${viewport.width}px. Route=${page.url()} Body=${(await page.locator('body').innerText()).slice(0, 1800)}`);
    });
    const printButton = dialog.getByRole('button', { name: 'In phiếu lương kỳ 2026-12' });
    await printButton.waitFor({ state: 'visible' });
    await page.emulateMedia({ media: 'print' });
    const printState = await page.evaluate(() => ({
      buttonDisplay: getComputedStyle(document.querySelector('[data-print-hide]')).display,
      dialogVisibility: getComputedStyle(document.querySelector('.payslip-print-root')).visibility,
      appVisibility: getComputedStyle(document.querySelector('main')).visibility,
      bodyText: document.querySelector('.payslip-print-root')?.innerText || '',
    }));
    if (printState.buttonDisplay !== 'none' || printState.dialogVisibility !== 'visible' || printState.appVisibility !== 'hidden') throw new Error(`Print isolation failed at ${viewport.width}px: ${JSON.stringify(printState)}`);
    if (!printState.bodyText.includes('Nhân viên QA') || !printState.bodyText.includes('26.000.000')) throw new Error(`Payslip detail is missing from the print view at ${viewport.width}px.`);
    const pdf = await page.pdf({ format: 'A4', printBackground: true });
    if (pdf.length < 1500 || !pdf.subarray(0, 5).equals(Buffer.from('%PDF-'))) throw new Error(`Invalid payslip PDF output at ${viewport.width}px.`);
    console.log(`${viewport.width}px payslip print QA PASS: only the selected payslip is visible and A4 PDF renders (${pdf.length} bytes).`);
    await page.close();
  }
  if (errors.length) throw new Error(`Browser runtime errors: ${errors.join('; ')}`);
} finally {
  await browser?.close();
  preview.kill();
}
