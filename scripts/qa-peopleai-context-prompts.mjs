import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previewUrl = 'http://127.0.0.1:4188';
const preview = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', '4188', '--strictPort'], { cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true });
const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox', '--disable-gpu'] });

try {
  let ready = false;
  for (let attempt = 0; attempt < 75 && !ready; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview could not start on port 4188.');
    try { ready = (await fetch(previewUrl)).ok; } catch { await new Promise((resolve) => setTimeout(resolve, 200)); }
  }
  if (!ready) throw new Error('Timed out waiting for the production preview.');

  for (const roleCase of [
    { role: 'CEO', path: '/departments', expected: ['toàn công ty', 'nghỉ phép của phòng'] },
    { role: 'EMPLOYEE', path: '/departments', expected: ['bao nhiêu ngày phép', 'chấm công tháng này'], hidden: ['toàn công ty', 'nghỉ phép của phòng', 'tổng hợp tình hình tuyển dụng'] },
    { role: 'CEO', path: '/payrolls', expected: ['phiếu lương tháng này', 'thuế thu nhập cá nhân'] },
    { role: 'CEO', path: '/recruitment', expected: ['tổng hợp tình hình tuyển dụng', 'tuyển dụng và các bước phỏng vấn'] },
    { role: 'HR_MANAGER', path: '/recruitment', expected: ['tổng hợp tình hình tuyển dụng', 'tuyển dụng và các bước phỏng vấn', 'quyền riêng tư'], hidden: ['đánh giá ứng viên', 'tự động lên lịch'] },
    { role: 'MANAGER', path: '/departments', expected: ['nghỉ phép của phòng'], hidden: ['tổng hợp tình hình tuyển dụng'] },
  ]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const runtimeErrors = [];
    let documentUploadSeen = false;
    let releaseDocument;
    const documentGate = new Promise(resolve => { releaseDocument = resolve; });
    page.on('pageerror', (error) => runtimeErrors.push(error.message));
    await page.route('**/api/**', async (route) => {
      const pathname = new URL(route.request().url()).pathname;
      if (pathname.endsWith('/ai/analyze-document')) {
        await documentGate;
        documentUploadSeen = route.request().method() === 'POST' && route.request().postData()?.includes('policy.pdf') === true;
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { fileName: 'policy.pdf', textLength: 40, extractedText: 'PDF extracted text for PeopleAI QA.', markdown: 'PeopleAI đã đọc tài liệu PDF.', usedModel: 'qa-mock' } }) });
        return;
      }
      const data = pathname.endsWith('/auth/refresh')
        ? { accessToken: 'peopleai-context-qa-token' }
        : pathname.endsWith('/auth/me')
          ? { _id: 'qa-user', employeeCode: 'QA001', fullName: 'PeopleAI QA', email: 'qa@example.test', role: roleCase.role, companyId: 'qa-company', isActive: true }
          : pathname.endsWith('/users')
            ? { success: true, users: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 }, stats: { totalEmployees: 0, activeCount: 0, leadershipCount: 0, unassignedDeptCount: 0 } }
            : pathname.endsWith('/departments')
              ? { success: true, data: [] }
              : pathname.endsWith('/notifications')
                ? { success: true, data: [], unreadCount: 0, pagination: { page: 1, limit: 5, total: 0, totalPages: 0 } }
                : { success: true, data: [] };
      const body = pathname.endsWith('/auth/refresh') || pathname.endsWith('/auth/me') ? { success: true, data } : data;
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    });
    await page.goto(`${previewUrl}${roleCase.path}`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Mở trợ lý PeopleAI' }).click();
    const suggestions = page.locator('button[aria-label^="Điền gợi ý:"]');
    await suggestions.first().waitFor({ state: 'visible', timeout: 15000 });
    const promptText = await suggestions.evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label') || ''));
    for (const label of roleCase.expected) if (!promptText.some((text) => text.toLowerCase().includes(label.toLowerCase()))) throw new Error(`${roleCase.role} ${roleCase.path}: missing ${label}: ${promptText.join(' | ')}`);
    for (const label of roleCase.hidden || []) if (promptText.some((text) => text.toLowerCase().includes(label.toLowerCase()))) throw new Error(`${roleCase.role} ${roleCase.path}: unexpected ${label}`);
    await suggestions.first().click();
    if (!(await page.getByPlaceholder(/Hỏi Gemini/).inputValue())) throw new Error(`${roleCase.role} ${roleCase.path}: selecting a suggestion did not populate the input.`);
    if (!await page.getByRole('button', { name: 'Đính kèm tài liệu' }).isVisible() || !await page.getByRole('button', { name: 'Gửi tin nhắn' }).isVisible()) throw new Error(`${roleCase.role} ${roleCase.path}: PeopleAI attachment/send controls need accessible names.`);
    if (roleCase.role === 'EMPLOYEE') {
      const fileInput = page.locator('input[type="file"][accept*=".pdf"]');
      await fileInput.setInputFiles({ name: 'policy.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7 QA document') });
      if (!await page.getByText('policy.pdf', { exact: true }).isVisible()) throw new Error('The PDF attachment was not shown in the pending attachment banner.');
      const input = page.getByRole('textbox', { name: 'Nhập câu hỏi cho PeopleAI' });
      const openHistory = page.getByRole('button', { name: 'Mở danh sách cuộc trò chuyện' });
      const upload = page.waitForRequest(request => request.url().endsWith('/ai/analyze-document'));
      await page.getByRole('button', { name: 'Gửi tin nhắn' }).click();
      await upload;
      await page.getByRole('button', { name: 'Tạo cuộc trò chuyện mới' }).click();
      await input.fill('Bản nháp riêng');
      releaseDocument();
      await page.waitForFunction(() => Object.keys(sessionStorage).some(key => key.startsWith('pi_chat_sessions_qa-user:doc:')));
      if (await page.getByText(/Ngữ cảnh tài liệu/).count() || await input.inputValue() !== 'Bản nháp riêng' || await page.getByText('PeopleAI đã đọc tài liệu PDF.').count()) throw new Error('Delayed PDF response escaped its conversation.');
      await page.getByRole('button', { name: 'Mở rộng cửa sổ PeopleAI toàn màn hình' }).click();
      for (const width of [360, 390, 768, 1440, 390]) {
        await page.setViewportSize({ width, height: 844 });
        await openHistory.waitFor({ state: width < 1024 ? 'visible' : 'hidden' });
        const field = await input.boundingBox();
        const close = await page.getByRole('button', { name: 'Đóng trợ lý PeopleAI' }).boundingBox();
        if (!field || field.width < 90 || !close || close.x + close.width > width) throw new Error('PeopleAI controls clipped at ' + width);
      }
      await openHistory.press('Enter');
      await page.getByRole('button', { name: 'Đóng danh sách cuộc trò chuyện' }).waitFor();
      const focusBlocked = await page.locator('input[aria-label="Nhập câu hỏi cho PeopleAI"]').evaluate(el => {
        el.focus();
        return el.closest('[inert]')?.inert && document.activeElement !== el;
      });
      if (!focusBlocked) throw new Error('Composer focusable behind history.');
      await page.keyboard.press('Escape');
      if (!await openHistory.evaluate(el => el === document.activeElement)) throw new Error('Escape did not restore history toggle focus.');
      await openHistory.press('Enter');
      await page.locator('button[aria-current="true"]').filter({ hasText: 'Cuộc trò chuyện mới' }).waitFor();
      await page.locator('button:not([aria-current])').filter({ has: page.locator('svg.lucide-message-square') }).last().press('Enter');
      await page.getByText('PeopleAI đã đọc tài liệu PDF.').waitFor({ state: 'visible', timeout: 10000 });
      await page.getByText(/Ngữ cảnh tài liệu/).waitFor();
      if (await input.inputValue()) throw new Error('Draft copied to PDF conversation.');
      await openHistory.click();
      const otherSession = page.getByRole('region', { name: 'Trợ lý PeopleAI' }).locator('button:not([aria-current])').filter({ has: page.locator('svg.lucide-message-square') });
      await otherSession.press('Enter');
      await input.waitFor();
      if (await input.inputValue() !== 'Bản nháp riêng' || await page.getByText(/Ngữ cảnh tài liệu/).count()) throw new Error('Draft not restored independently.');
      await openHistory.click();
      await otherSession.press('Enter');
      await page.getByText(/Ngữ cảnh tài liệu/).waitFor();
      await page.reload();
      await page.getByText(/Ngữ cảnh tài liệu/).waitFor();
      await page.getByRole('button', { name: 'Thoát file' }).click();
      if (await page.evaluate(() => Object.keys(sessionStorage).some(key => key.startsWith('pi_chat_sessions_qa-user:doc:')))) throw new Error('Detached PDF still active.');
      if (!documentUploadSeen) throw new Error('PeopleAI did not send the selected PDF to the document analysis API.');
    }
    const layout = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
    if (layout.document > 390) throw new Error(`PeopleAI prompt bar overflows at 390px: ${JSON.stringify(layout)}`);
    if (runtimeErrors.length) throw new Error(`${roleCase.role} ${roleCase.path} runtime errors: ${runtimeErrors.join('; ')}`);
    console.log(`${roleCase.role} ${roleCase.path}: scoped prompts and input selection PASS.`);
    await page.close();
  }
  console.log('PeopleAI context prompt QA PASS.');
} finally {
  await browser.close();
  preview.kill();
}
