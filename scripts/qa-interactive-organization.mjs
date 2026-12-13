import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 4186;
const url = `http://127.0.0.1:${port}`;
const preview = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
  cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true,
});
let browser;
const tree = [
  { _id: 'root-tech', companyId: 'qa', name: 'Công nghệ', code: 'TECH', description: 'Khối phát triển sản phẩm.', employeeCount: 8, managerId: { _id: 'mgr-tech', fullName: 'Minh Tech', employeeCode: 'M-01' }, children: [
    { _id: 'dept-platform', companyId: 'qa', name: 'Nền tảng', code: 'PLATFORM', employeeCount: 5, managerId: { _id: 'mgr-platform', fullName: 'An Platform', employeeCode: 'M-02' }, children: [] },
    { _id: 'dept-quality', companyId: 'qa', name: 'Đảm bảo chất lượng', code: 'QA', employeeCount: 3, managerId: null, children: [] },
  ] },
  { _id: 'root-people', companyId: 'qa', name: 'Con người', code: 'PEOPLE', employeeCount: 2, managerId: null, children: [
    { _id: 'dept-talent', companyId: 'qa', name: 'Thu hút nhân tài', code: 'TALENT', employeeCount: 2, managerId: null, children: [] },
  ] },
];

try {
  let ready = false;
  for (let attempt = 0; attempt < 60 && !ready; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview could not start.');
    try { ready = (await fetch(url)).ok; } catch { await new Promise((resolve) => setTimeout(resolve, 250)); }
  }
  if (!ready) throw new Error('Timed out waiting for the production preview.');
  browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const errors = [];
  for (const viewport of [{ width: 360, height: 800 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    const page = await browser.newPage({ viewport });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/api/**', async (route) => {
      const pathname = new URL(route.request().url()).pathname;
      const data = pathname.endsWith('/auth/refresh')
        ? { success: true, data: { accessToken: 'organization-qa-token' } }
        : pathname.endsWith('/auth/me')
          ? { success: true, data: { _id: 'qa-ceo', employeeCode: 'CEO-QA', fullName: 'CEO QA', email: 'ceo@example.test', role: 'CEO', companyId: 'qa', isActive: true } }
          : pathname.endsWith('/departments')
            ? { success: true, data: tree }
            : pathname.endsWith('/departments/list')
              ? { success: true, data: [] }
              : pathname.endsWith('/users')
                ? { success: true, users: [{ _id: 'qa-member', companyId: 'qa', fullName: 'Nhân QA', employeeCode: 'QA-01', email: 'member@example.test', phone: '0900000000', role: 'EMPLOYEE', departmentId: 'dept-quality', hireDate: '2025-01-15', isActive: true }], pagination: { page: 1, limit: 100, total: 1, totalPages: 1 } }
                : { success: true, data: [] };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(data) });
    });
    await page.goto(`${url}/departments`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Sơ Đồ Phân Cấp Phòng Ban' }).waitFor({ state: 'visible', timeout: 15000 });
    const chart = page.locator('[data-ui="organization-tree"]');
    await chart.waitFor({ state: 'visible' });
    const search = page.getByPlaceholder('Tìm theo tên khối hoặc mã phòng ban...');
    await search.fill('QA');
    if (await chart.getByRole('heading', { name: 'Công nghệ', exact: true }).count() !== 1 || await chart.getByRole('heading', { name: 'Con người', exact: true }).count() !== 0) throw new Error(`Department search did not retain only the matching parent at ${viewport.width}px.`);
    if (await chart.getByRole('heading', { name: 'Đảm bảo chất lượng', exact: true }).count() !== 1 || await chart.getByRole('heading', { name: 'Nền tảng', exact: true }).count() !== 0) throw new Error(`Child search showed nonmatching sibling departments at ${viewport.width}px.`);

    await search.fill('');
    const zoom = page.getByRole('slider', { name: 'Tỷ lệ sơ đồ tổ chức' });
    await zoom.fill('120');
    if (await chart.getAttribute('data-zoom') !== '120') throw new Error(`Organization zoom was not applied at ${viewport.width}px.`);
    await page.getByRole('button', { name: 'Thu nhỏ sơ đồ' }).click();
    if (await chart.getAttribute('data-zoom') !== '110') throw new Error(`Zoom control did not step down at ${viewport.width}px.`);
    await page.getByRole('button', { name: 'Thu gọn các nhánh' }).click();
    if (await chart.getByRole('heading', { name: 'Nền tảng', exact: true }).isVisible()) throw new Error(`Collapse all left a department branch open at ${viewport.width}px.`);
    await page.getByRole('button', { name: 'Mở rộng các nhánh' }).click();
    if (!await chart.getByRole('heading', { name: 'Nền tảng', exact: true }).isVisible()) throw new Error(`Expand all did not restore a department branch at ${viewport.width}px.`);

    const membersTrigger = page.getByRole('button', { name: '8 nhân sự', exact: true });
    await membersTrigger.click();
    const membersDialog = page.getByRole('dialog', { name: 'Công nghệ' });
    await membersDialog.waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Đóng danh sách nhân sự phòng Công nghệ');
    const memberProfileAction = membersDialog.getByRole('button', { name: 'Xem hồ sơ nhân sự Nhân QA' });
    await memberProfileAction.focus();
    if (!await memberProfileAction.evaluate((element) => element === document.activeElement)) throw new Error(`Department member profile action was not keyboard focusable at ${viewport.width}px.`);
    await page.keyboard.press('Escape');
    await membersDialog.waitFor({ state: 'hidden' });
    if (!await membersTrigger.evaluate((button) => button === document.activeElement)) throw new Error(`Department member dialog did not restore focus at ${viewport.width}px.`);

    const layout = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
    if (layout.document > viewport.width) throw new Error(`Organization chart overflows at ${viewport.width}px: ${JSON.stringify(layout)}`);
    console.log(`${viewport.width}px organization QA PASS: scoped search, zoom/collapse, named members dialog, Escape/focus restoration, keyboard-accessible member action, no horizontal overflow.`);
    await page.close();
  }
  if (errors.length) throw new Error(`Browser runtime errors: ${errors.join('; ')}`);
} finally {
  await browser?.close();
  preview.kill();
}
