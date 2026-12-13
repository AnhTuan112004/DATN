import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previewUrl = 'http://127.0.0.1:4193';
const preview = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', '4193', '--strictPort'], { cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true });
const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox', '--disable-gpu'] });
let records = [{ _id: 'policy-1', companyId: 'qa-company', title: 'Quy định nghỉ phép', content: 'Nhân viên gửi đơn trước ngày nghỉ.', category: 'LEAVE_POLICY', sourceDocument: 'Sổ tay nhân viên.docx' }];
let failSearch = false;

try {
  let ready = false;
  for (let attempt = 0; attempt < 75 && !ready; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview could not start on port 4193.');
    try { ready = (await fetch(previewUrl)).ok; } catch { await new Promise((resolve) => setTimeout(resolve, 200)); }
  }
  if (!ready) throw new Error('Timed out waiting for the production preview.');

  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const runtimeErrors = [];
  let uploadContentType = '';
  page.on('pageerror', (error) => runtimeErrors.push(error.message));
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const pathname = url.pathname;
    const method = route.request().method();
    if (pathname.endsWith('/auth/refresh')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { accessToken: 'qa-rag-token' } }) });
    } else if (pathname.endsWith('/auth/me')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { _id: 'qa-ceo', employeeCode: 'QA001', fullName: 'RAG QA', email: 'rag@example.test', role: 'CEO', companyId: 'qa-company', isActive: true } }) });
    } else if (pathname.endsWith('/policies/search')) {
      if (failSearch) await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ success: false, error: 'QA simulated policy search outage' }) });
      else await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: records }) });
    } else if (pathname.endsWith('/policies/upload') && method === 'POST') {
      uploadContentType = route.request().headers()['content-type'] || '';
      records = [...records, { _id: 'policy-upload', companyId: 'qa-company', title: 'Quy chế bảo mật', content: 'Bảo vệ thông tin nội bộ.', category: 'INTERNAL_POLICY', sourceDocument: 'quy-che.txt' }];
      await new Promise((resolve) => setTimeout(resolve, 250));
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ success: true, message: 'Đã nạp', data: records.at(-1) }) });
    } else if (pathname === '/api/policies' && method === 'POST') {
      const input = route.request().postDataJSON();
      const item = { _id: 'policy-manual', companyId: 'qa-company', ...input };
      records = [...records, item];
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ success: true, data: item }) });
    } else if (/\/policies\/[^/]+$/.test(pathname) && method === 'PATCH') {
      const id = pathname.split('/').at(-1);
      records = records.map((item) => item._id === id ? { ...item, ...route.request().postDataJSON() } : item);
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: records.find((item) => item._id === id) }) });
    } else if (/\/policies\/[^/]+$/.test(pathname) && method === 'DELETE') {
      records = records.filter((item) => item._id !== pathname.split('/').at(-1));
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, message: 'deleted' }) });
    } else {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [] }) });
    }
  });

  await page.goto(`${previewUrl}/rag-knowledge`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Kho Tri Thức & Nội Quy AI' }).waitFor({ state: 'visible', timeout: 15000 });
  await page.getByText('Quy định nghỉ phép', { exact: true }).waitFor({ state: 'visible' });

  failSearch = true;
  await page.getByRole('button', { name: 'Tải lại danh sách nội quy' }).click();
  await page.getByRole('alert').filter({ hasText: 'QA simulated policy search outage' }).waitFor({ state: 'visible' });
  if (await page.getByText('Chưa có tài liệu nào trong kho tri thức.', { exact: true }).count()) throw new Error('Policy API failure was presented as an empty library.');
  failSearch = false;
  await page.getByRole('button', { name: 'Thử tải lại danh sách' }).click();
  await page.getByText('Quy định nghỉ phép', { exact: true }).waitFor({ state: 'visible' });
  console.log('RAG list loading/error/empty distinction and recovery PASS.');

  const fileInput = page.getByLabel('Tệp tài liệu (.pdf, .docx, .doc, .txt)');
  await fileInput.setInputFiles({ name: 'virus.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('bad') });
  await page.getByRole('alert').filter({ hasText: 'Định dạng chưa hỗ trợ' }).waitFor({ state: 'visible' });
  if (await page.getByRole('button', { name: 'Nạp vào Kho AI' }).isDisabled()) throw new Error('RAG upload action should remain available for a subsequent valid file.');
  await fileInput.setInputFiles({ name: 'oversized.txt', mimeType: 'text/plain', buffer: Buffer.alloc(10 * 1024 * 1024 + 1, 65) });
  await page.getByRole('alert').filter({ hasText: 'vượt quá giới hạn 10 MB' }).waitFor({ state: 'visible' });

  await page.locator('div.border-dashed').filter({ hasText: 'Kéo thả tệp vào đây' }).evaluate((dropZone) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(['Bảo vệ thông tin nội bộ.'], 'quy-che.txt', { type: 'text/plain' }));
    dropZone.dispatchEvent(new DragEvent('dragover', { bubbles: true, dataTransfer: transfer }));
    dropZone.dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: transfer }));
  });
  await page.getByText('quy-che.txt', { exact: true }).waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Nạp vào Kho AI' }).click();
  await page.getByRole('status').filter({ hasText: 'Đang tải tệp lên kho tri thức' }).waitFor({ state: 'visible' });
  await page.getByText('Quy chế bảo mật', { exact: true }).waitFor({ state: 'visible', timeout: 10000 });
  if (!uploadContentType.startsWith('multipart/form-data; boundary=')) throw new Error(`Multipart boundary missing: ${uploadContentType}`);
  console.log('RAG drag/drop form selection, file validation, upload state, multipart boundary PASS.');

  await page.getByRole('button', { name: 'Nhập trực tiếp' }).click();
  await page.getByLabel('Tiêu đề hiển thị khi trích dẫn').fill('Hướng dẫn làm việc từ xa');
  await page.getByLabel('Danh mục tri thức').selectOption('WORKING_HOURS');
  await page.getByLabel('Nội dung quy định chi tiết').fill('Nhân viên cập nhật lịch làm việc từ xa với quản lý.');
  await page.getByRole('button', { name: 'Lưu điều khoản' }).click();
  await page.getByText('Hướng dẫn làm việc từ xa', { exact: true }).waitFor({ state: 'visible', timeout: 10000 });
  const editOpener = page.getByRole('button', { name: 'Sửa tài liệu Hướng dẫn làm việc từ xa' });
  await editOpener.click();
  const dialog = page.getByRole('dialog', { name: 'Chỉnh sửa tài liệu nội quy' });
  await page.waitForFunction(() => document.activeElement?.id === 'edit-policy-title-input');
  await page.keyboard.press('Shift+Tab');
  if (!(await dialog.getByRole('button', { name: 'Đóng chỉnh sửa tài liệu' }).evaluate((el) => el === document.activeElement))) throw new Error('RAG edit dialog could not move focus to its close control.');
  await page.keyboard.press('Shift+Tab');
  if (!(await dialog.getByRole('button', { name: 'Lưu thay đổi' }).evaluate((el) => el === document.activeElement))) throw new Error('RAG edit dialog did not wrap Shift+Tab to its last control.');
  await page.keyboard.press('Tab');
  if (!(await dialog.getByRole('button', { name: 'Đóng chỉnh sửa tài liệu' }).evaluate((el) => el === document.activeElement))) throw new Error('RAG edit dialog did not wrap Tab to its first control.');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  if (!(await editOpener.evaluate((el) => el === document.activeElement))) throw new Error('RAG edit dialog did not restore focus to its opener.');
  await editOpener.click();
  await dialog.getByLabel('Tiêu đề').fill('Hướng dẫn làm việc linh hoạt');
  await dialog.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await page.getByText('Hướng dẫn làm việc linh hoạt', { exact: true }).waitFor({ state: 'visible', timeout: 10000 });
  page.once('dialog', (dialogEvent) => dialogEvent.accept());
  await page.getByRole('button', { name: 'Xóa tài liệu Hướng dẫn làm việc linh hoạt' }).click();
  await page.getByText('Hướng dẫn làm việc linh hoạt', { exact: true }).waitFor({ state: 'detached', timeout: 10000 });

  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw new Error(`RAG page overflows horizontally at ${width}px.`);
  }
  if (runtimeErrors.length) throw new Error(`RAG page runtime errors: ${runtimeErrors.join('; ')}`);
  console.log('RAG manual create/edit/delete and 360/390/768/1440px layout PASS.');
  await page.close();
} finally {
  await browser.close();
  preview.kill();
}
