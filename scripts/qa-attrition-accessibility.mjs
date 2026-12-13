import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 4197;
const url = `http://127.0.0.1:${port}`;
const preview = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true });
let browser;

try {
  let ready = false;
  for (let attempt = 0; attempt < 75 && !ready; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview could not start.');
    try { ready = (await fetch(url)).ok; } catch { await new Promise((resolve) => setTimeout(resolve, 200)); }
  }
  if (!ready) throw new Error('Timed out waiting for the production preview.');

  browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--no-sandbox', '--disable-gpu'] });
  const employee = {
    userId: 'qa-risk-employee', employeeCode: 'RISK-QA', fullName: 'Risk QA Employee', email: 'risk@example.test', role: 'EMPLOYEE', department: { id: 'qa-department', name: 'Sản phẩm' },
    features: { overTime: 1, otHoursMonth: 12, yearsAtCompany: 3, totalWorkingYears: 5, monthlyIncome: 25000000, numCompaniesWorked: 2, distanceFromHome: 5 },
    prediction: { probability: 0.6, riskScore: 60, riskLevel: 'HIGH', riskColor: 'rose', riskLabel: 'Nguy cơ cao', primaryRiskFactors: [], recommendedAction: 'HR trao đổi trực tiếp với nhân viên.' },
  };
  const errors = [];
  for (const viewport of [{ width: 360, height: 800 }, { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    const page = await browser.newPage({ viewport });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/api/**', async (route) => {
      const pathname = new URL(route.request().url()).pathname;
      let body = { success: true, data: [] };
      if (pathname.endsWith('/auth/refresh')) body = { success: true, data: { accessToken: 'attrition-qa-token' } };
      else if (pathname.endsWith('/auth/me')) body = { success: true, data: { _id: 'qa-ceo', employeeCode: 'CEO-QA', fullName: 'CEO QA', email: 'ceo@example.test', role: 'CEO', companyId: 'qa-company', isActive: true } };
      else if (pathname.endsWith('/departments/list')) body = { success: true, data: [] };
      else if (pathname.endsWith('/analytics/attrition-risk')) body = { success: true, data: {
        summary: { totalEmployees: 1, highRiskCount: 1, highRiskPercentage: 100, mediumRiskCount: 0, mediumRiskPercentage: 0, lowRiskCount: 0, lowRiskPercentage: 0, averageRiskScore: 60 },
        topRiskEmployees: [employee], allEmployees: [employee], departmentBreakdown: [],
        featureImportance: [{ feature: 'otHoursMonth', label: 'Giờ làm thêm', weight: 0.5, impact: 'TĂNG_RỦI_RO', absWeight: 0.5 }],
        disclaimer: 'Thông tin dự báo chỉ mang tính tham khảo.',
      } };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    });

    await page.goto(`${url}/retention`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: /Dự báo thôi việc/ }).waitFor({ state: 'visible', timeout: 15000 });
    const trigger = page.getByRole('button', { name: 'Xem chi tiết cơ chế đánh giá' }).first();
    await trigger.click();
    const drawer = page.getByRole('dialog', { name: 'Cách mô hình đánh giá nguy cơ' });
    await drawer.waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Đóng cơ chế đánh giá nguy cơ');
    await page.evaluate(() => (document.activeElement instanceof HTMLElement ? document.activeElement.blur() : undefined));
    await page.keyboard.press('Tab');
    if (!await drawer.evaluate((element) => element.contains(document.activeElement))) throw new Error(`Attrition explanation drawer allowed Tab to escape at ${viewport.width}px.`);
    await page.keyboard.press('Escape');
    await drawer.waitFor({ state: 'hidden' });
    if (!await trigger.evaluate((element) => element === document.activeElement)) throw new Error(`Attrition explanation drawer did not restore focus at ${viewport.width}px.`);
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw new Error(`Attrition page overflows at ${viewport.width}px.`);
    console.log(`${viewport.width}px attrition explanation drawer name, focus trap, Escape, focus restore and responsive layout PASS.`);
    await page.close();
  }
  if (errors.length) throw new Error(`Attrition browser runtime errors: ${errors.join('; ')}`);
} finally {
  await browser?.close();
  preview.kill();
}
