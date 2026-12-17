import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previewUrl = 'http://127.0.0.1:4189';
const preview = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', '4189', '--strictPort'], { cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true });
const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox', '--disable-gpu'] });

try {
  let ready = false;
  for (let attempt = 0; attempt < 75 && !ready; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview could not start on port 4189.');
    try { ready = (await fetch(previewUrl)).ok; } catch { await new Promise((resolve) => setTimeout(resolve, 200)); }
  }
  if (!ready) throw new Error('Timed out waiting for the production preview.');

  for (const roleCase of [{ role: 'CEO', failSave: false }, { role: 'HR_MANAGER', failSave: false }, { role: 'MANAGER', failSave: true }, { role: 'EMPLOYEE', failSave: false }]) {
    const { role, failSave } = roleCase;
    let preferences = { density: 'COMFORTABLE', visibleWidgets: ['employeeHub', 'payroll', 'notifications', 'assistant', 'shortcuts', 'attendanceChart'], widgetOrder: ['employeeHub', 'payroll', 'notifications', 'assistant', 'shortcuts'], favoriteShortcuts: [] };
    let failLocationsRequests = false;
    let failAttendanceRequests = false;
    let recruitmentRequests = 0;
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const runtimeErrors = [];
    let gpsSubmission = null;
    await page.addInitScript(() => {
      window.__qaGeoCalls = 0;
      window.__qaGeoMode = 'success';
      Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
        getCurrentPosition(success, failure) {
          window.__qaGeoCalls += 1;
          if (window.__qaGeoMode === 'denied') failure({ code: 1, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3, message: 'Permission denied' });
          else success({ coords: { latitude: 21.0285, longitude: 105.8542, accuracy: 12 } });
        },
      } });
    });
    page.on('pageerror', (error) => runtimeErrors.push(error.message));
    await page.route('**/api/**', async (route) => {
      const pathname = new URL(route.request().url()).pathname;
      const method = route.request().method();
      if (failLocationsRequests && pathname.endsWith('/companies/locations')) {
        await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ success: false, error: 'QA simulated locations outage' }) });
        return;
      }
      if (failAttendanceRequests && (pathname.endsWith('/attendance/today') || pathname.endsWith('/attendance/my-history'))) {
        await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ success: false, error: 'QA simulated attendance outage' }) });
        return;
      }
      if (pathname.endsWith('/ai/chat')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { success: true, type: 'template', tool: 'ceo_company_summary', usedModel: 'qa', latencyMs: 1, markdown: '## Tóm tắt\n| Phòng ban | Mã PB | Quân số | Quản lý phụ trách |\n|---|---|---|---|\n| Sales | SLS | 3 người | SECRET MANAGER NAME |' } }) });
        return;
      }
      if (pathname.endsWith('/attendance/gps') && method === 'POST') {
        gpsSubmission = JSON.parse(route.request().postData() || '{}');
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, actionType: 'CHECK_IN', message: 'Đã ghi nhận vào ca.', data: { actionType: 'CHECK_IN', date: '2026-12-13', checkTime: '2026-12-13T01:30:00.000Z', formattedTime: '08:30', matchedLocation: { name: 'Văn phòng QA', distanceMeters: 0, radiusMeters: 100 }, isLate: false, workDurationMinutes: 0, method: 'GPS', attendanceLogId: 'qa-attendance' } }) });
        return;
      }
      if (pathname.endsWith('/users/me/workspace-preferences')) {
        if (method === 'PUT' && failSave) {
          await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ success: false, error: 'QA simulated offline save' }) });
          return;
        }
        if (method === 'PUT') preferences = JSON.parse(route.request().postData() || '{}');
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: preferences }) });
        return;
      }
      if (pathname.endsWith('/recruitment/jobs')) {
        recruitmentRequests += 1;
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [
          { _id: 'qa-job-open', title: 'Data Analyst', status: 'OPEN', candidates: [
            { fullName: 'QA Hidden Candidate', email: 'candidate.private@example.test', status: 'APPLIED' },
            { fullName: 'QA Interview Candidate', email: 'interview.private@example.test', status: 'INTERVIEW', interviewDetails: { interviewDate: '2026-12-18' } },
            { fullName: 'QA Rejected Candidate', email: 'rejected.private@example.test', status: 'REJECTED' },
            { fullName: 'QA Hired Candidate', email: 'hired.private@example.test', status: 'HIRED' },
          ] },
          { _id: 'qa-job-closed', title: 'Closed Designer Role', status: 'CLOSED', candidates: [
            { fullName: 'QA Closed Candidate', email: 'closed.private@example.test', status: 'INTERVIEW', interviewDetails: { interviewDate: '2026-12-18' } },
          ] },
        ] }) });
        return;
      }
      const data = pathname.endsWith('/auth/refresh')
        ? { accessToken: `workspace-${role.toLowerCase()}-token` }
        : pathname.endsWith('/auth/me')
          ? { _id: `workspace-${role.toLowerCase()}`, employeeCode: 'QA001', fullName: 'Workspace QA', email: 'workspace@example.test', role, companyId: 'qa-company', isActive: true }
          : pathname.endsWith('/leave-requests')
            ? { success: true, items: role === 'MANAGER' ? [{ _id: 'qa-leave-review', companyId: 'qa-company', userId: { _id: 'qa-leave-employee', fullName: 'Leave Review QA', employeeCode: 'EMP-QA', email: 'leave@example.test' }, type: 'ANNUAL', status: 'PENDING', startDate: '2026-12-20T00:00:00.000Z', endDate: '2026-12-20T00:00:00.000Z', durationDays: 1, reason: 'Yêu cầu nghỉ phép kiểm thử giao diện', createdAt: '2026-12-13T08:00:00.000Z' }] : [], pagination: { page: 1, limit: 5, total: role === 'MANAGER' ? 1 : 0, totalPages: 1 } }
            : pathname.endsWith('/companies/locations')
              ? [{ locationId: 'qa-office', name: 'Văn phòng QA', latitude: 21.0285, longitude: 105.8542, radiusMeters: 100, isPrimary: true }]
              : pathname.endsWith('/attendance/today')
                ? { hasCheckIn: false, hasCheckOut: false, status: 'ABSENT', checkInTime: null, checkOutTime: null, isLate: false, workDurationMinutes: 0, method: null }
                : pathname.endsWith('/attendance/my-history')
                  ? []
                  : pathname.endsWith('/users')
              ? { success: true, users: [], pagination: { page: 1, limit: 1, total: 0, totalPages: 1 }, stats: { totalEmployees: 0, activeCount: 0, leadershipCount: 0, unassignedDeptCount: 0 } }
              : pathname.endsWith('/notifications')
                ? { success: true, data: [], unreadCount: 0, pagination: { page: 1, limit: 5, total: 0, totalPages: 1 } }
                : pathname.endsWith('/companies/employee-hub')
                  ? { companyName: 'QA', newsArticles: [], holidays: [], events: [], onboardingGuides: [], learningPaths: [], celebrations: [], surveys: [] }
                  : pathname.endsWith('/attendance/company-today')
                    ? { date: '2026-12-13', activeEmployees: 0, checkedIn: 0, checkedOut: 0, late: 0, withoutCheckInRecord: 0 }
                    : pathname.endsWith('/analytics/attrition-risk')
                      ? { summary: { totalEmployees: 0, highRiskCount: 0, highRiskPercentage: 0, mediumRiskCount: 0, mediumRiskPercentage: 0, lowRiskCount: 0, lowRiskPercentage: 0, averageRiskScore: 0 }, disclaimer: 'Dữ liệu dự báo chỉ mang tính định hướng.' }
                      : pathname.includes('/payrolls/period/')
                        ? { success: true, data: [], summary: { totalGross: 0, totalNet: 0, totalPit: 0, totalInsurance: 0, isLocked: false } }
                        : [];
      const body = pathname.endsWith('/auth/refresh') || pathname.endsWith('/auth/me')
        ? { success: true, data }
        : pathname.endsWith('/leave-requests') || pathname.endsWith('/users') || pathname.endsWith('/notifications') || pathname.includes('/payrolls/period/')
        ? data
        : { success: true, data };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    });

    await page.goto(`${previewUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: /Chào buổi/ }).waitFor({ state: 'visible', timeout: 15000 });
    if (role === 'CEO' || role === 'HR_MANAGER') {
      const recruitmentSummary = page.getByRole('region', { name: 'Tổng quan tuyển dụng' });
      await recruitmentSummary.waitFor({ state: 'visible', timeout: 10000 });
      const metrics = (await recruitmentSummary.locator('div.rounded-xl.bg-surface-2.p-4').allTextContents()).map((text) => text.replace(/\s+/g, ' ').trim());
      if (JSON.stringify(metrics) !== JSON.stringify(['Vị trí đang mở1', 'Hồ sơ đang xử lý2', 'Phỏng vấn đã lên lịch1'])) throw new Error(`${role} dashboard recruitment aggregation is inaccurate: ${JSON.stringify(metrics)}`);
      if (await page.getByText(/QA (Hidden|Interview|Rejected|Hired) Candidate|candidate\.private@example\.test/).count()) throw new Error(`${role} dashboard rendered applicant identity instead of aggregate hiring metrics.`);
      if (recruitmentRequests !== 1) throw new Error(`${role} dashboard should load the authorized hiring summary once, received ${recruitmentRequests} requests.`);
    } else if (await page.getByRole('region', { name: 'Tổng quan tuyển dụng' }).count() || recruitmentRequests) {
      throw new Error(`${role} dashboard requested or exposed internal recruitment data.`);
    }
    if (await page.evaluate(() => window.__qaGeoCalls) !== 0) throw new Error(`${role} geolocation permission was requested before entering attendance.`);
    if (role === 'CEO') {
      const workspace = page.locator('[data-workspace]');
      const comfortablePadding = await workspace.evaluate((element) => getComputedStyle(element).paddingTop);
      await page.getByRole('button', { name: 'Menu tài khoản', exact: true }).click();
      const compactToggle = page.getByRole('button', { name: /Bố cục gọn/ });
      await compactToggle.click();
      await page.waitForFunction(() => document.querySelector('[data-workspace]')?.getAttribute('data-density') === 'compact');
      const compactPadding = await workspace.evaluate((element) => getComputedStyle(element).paddingTop);
      if (comfortablePadding === compactPadding) throw new Error('Compact layout toggle changed its state but did not change visible workspace density.');
      await compactToggle.click();
      await page.waitForFunction(() => document.querySelector('[data-workspace]')?.getAttribute('data-density') === 'comfortable');
      await page.getByRole('button', { name: 'Đóng menu tài khoản' }).click();
      console.log(`CEO: compact layout visibly changes workspace padding (${comfortablePadding} → ${compactPadding}) PASS.`);
    }
    const mobileNavigation = page.getByRole('navigation', { name: 'Điều hướng nhanh trên điện thoại' });
    await mobileNavigation.waitFor({ state: 'visible' });
    await mobileNavigation.getByRole('button', { name: 'Mở rộng' }).click();
    const mobileSheet = page.getByRole('dialog', { name: /Không gian/ });
    await mobileSheet.waitFor({ state: 'visible' });
    if (role === 'EMPLOYEE' && await mobileSheet.getByRole('link', { name: 'Hồ sơ nhân sự' }).count()) throw new Error('Employee mobile sheet exposed employee management.');
    if (role === 'CEO' && await mobileSheet.getByRole('link', { name: 'Nhật ký Kiểm toán' }).count() !== 1) throw new Error('CEO mobile sheet hid the authorized audit route.');
    if (role === 'HR_MANAGER' && await mobileSheet.getByRole('link', { name: 'Nội dung Web & Tin tức' }).count() !== 1) throw new Error('HR mobile sheet hid the authorized Careers CMS route.');
    if (role === 'HR_MANAGER' && await mobileSheet.getByRole('link', { name: 'Nhật ký Kiểm toán' }).count()) throw new Error('HR mobile sheet exposed the CEO-only audit route.');
    if (role === 'MANAGER' && await mobileSheet.getByRole('link', { name: 'Hồ sơ nhân sự' }).count() !== 1) throw new Error('Manager mobile sheet hid the authorized employee route.');
    await page.keyboard.press('Escape');
    await mobileSheet.waitFor({ state: 'hidden' });
    if (await mobileNavigation.getByRole('button', { name: 'Mở rộng' }).evaluate((button) => button !== document.activeElement)) throw new Error(`${role} mobile sheet did not return focus to its trigger.`);
    for (const width of [360, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      const widthOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      if (widthOverflow) throw new Error(`${role} dashboard overflowed horizontally at ${width}px.`);
      if (width >= 768 && await mobileNavigation.isVisible()) throw new Error(`${role} mobile navigation remained visible at ${width}px.`);
      if (width < 768 && !(await mobileNavigation.isVisible())) throw new Error(`${role} mobile navigation disappeared at ${width}px.`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('navigation', { name: 'Điều hướng nhanh trên điện thoại' }).getByRole('link', { name: 'Chấm công' }).click();
    await page.getByRole('heading', { name: 'Điểm Danh & Ghi Nhận Công' }).waitFor({ state: 'visible', timeout: 15000 });
    if (await page.evaluate(() => window.__qaGeoCalls) !== 0) throw new Error(`${role} attendance page requested geolocation permission without a user action.`);
    const attendanceAction = page.getByRole('button', { name: 'Cho phép vị trí để chấm công' });
    await attendanceAction.click();
    await page.getByText('HỢP LỆ — TRONG VÙNG CHẤM CÔNG VĂN PHÒNG').waitFor({ state: 'visible', timeout: 10000 });
    const checkIn = page.getByRole('button', { name: 'Vào ca' });
    if (await checkIn.count() !== 1) throw new Error(`${role} valid office location did not expose the check-in action.`);
    await checkIn.click();
    await page.getByText('Đã ghi nhận vào ca.').waitFor({ state: 'visible', timeout: 10000 });
    if (!gpsSubmission || Math.abs(gpsSubmission.latitude - 21.0285) > 0.00001 || gpsSubmission.accuracy !== 12) throw new Error(`${role} explicit GPS check-in request did not preserve the validated coordinates.`);
    await page.evaluate(() => { window.__qaGeoMode = 'denied'; });
    await page.getByRole('button', { name: 'Làm mới vị trí' }).click();
    await page.getByText('Quyền truy cập vị trí GPS bị từ chối.', { exact: false }).waitFor({ state: 'visible', timeout: 10000 });
    await page.getByText('Cách bật quyền vị trí').waitFor({ state: 'visible' });
    if (await page.getByRole('button', { name: 'Thử lại vị trí' }).count() !== 1) throw new Error(`${role} denied GPS did not expose a retry action.`);
    const geoCallsBeforeRetry = await page.evaluate(() => window.__qaGeoCalls);
    await page.getByRole('button', { name: 'Thử lại vị trí' }).click();
    if (await page.evaluate(() => window.__qaGeoCalls) !== geoCallsBeforeRetry + 1) throw new Error(`${role} GPS retry button did not request a fresh position.`);
    if (await page.getByRole('button', { name: 'Thử lại vị trí' }).count() !== 1) throw new Error(`${role} retry action did not attempt GPS again.`);
    await page.evaluate(() => { window.__qaGeoMode = 'success'; });
    await page.getByRole('button', { name: 'Làm mới vị trí' }).click();
    await page.getByText('HỢP LỆ — TRONG VÙNG CHẤM CÔNG VĂN PHÒNG').waitFor({ state: 'visible', timeout: 10000 });
    for (const width of [360, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw new Error(`${role} attendance overflowed horizontally at ${width}px.`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    if (role === 'EMPLOYEE') {
      await page.getByRole('navigation', { name: 'Điều hướng nhanh trên điện thoại' }).getByRole('link', { name: 'Đơn từ' }).click();
      await page.getByRole('heading', { name: 'Quản Lý Đơn Từ & Phê Duyệt' }).waitFor({ state: 'visible', timeout: 15000 });
      const leaveOpener = page.getByRole('button', { name: 'Tạo Đơn Mới' });
      await leaveOpener.click();
      const leaveDialog = page.getByRole('dialog', { name: 'Tạo Đơn Nghỉ Phép & Đề Xuất Công' });
      await leaveDialog.waitFor({ state: 'visible' });
      await page.evaluate(() => (document.activeElement instanceof HTMLElement ? document.activeElement.blur() : undefined));
      await page.keyboard.press('Tab');
      if (!await leaveDialog.evaluate((dialog) => dialog.contains(document.activeElement))) throw new Error('Create leave dialog did not pull keyboard focus back from outside content.');
      await page.keyboard.press('Escape');
      await leaveDialog.waitFor({ state: 'hidden' });
      if (!await leaveOpener.evaluate((button) => button === document.activeElement)) throw new Error('Create leave dialog did not restore focus to its opener.');
      console.log('EMPLOYEE: shared dialog hook keeps outside Tab focus in the modal and restores focus after Escape PASS.');
    }
    if (role === 'MANAGER') {
      await page.getByRole('navigation', { name: 'Điều hướng nhanh trên điện thoại' }).getByRole('link', { name: 'Đơn từ' }).click();
      await page.getByRole('heading', { name: 'Quản Lý Đơn Từ & Phê Duyệt' }).waitFor({ state: 'visible', timeout: 15000 });
      const approvalTrigger = page.getByRole('button', { name: 'Duyệt cấp 1 đơn của Leave Review QA' });
      await approvalTrigger.click();
      const approvalDialog = page.getByRole('dialog', { name: 'Xem Xét & Phê Duyệt Đơn Từ' });
      await approvalDialog.waitFor({ state: 'visible' });
      await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Đóng phê duyệt đơn từ');
      await page.keyboard.press('Escape');
      await approvalDialog.waitFor({ state: 'hidden' });
      if (!await approvalTrigger.evaluate((button) => button === document.activeElement)) throw new Error('Leave approval did not restore focus to the request action after Escape.');
      console.log('MANAGER: leave approval dialog has a name, keyboard close and focus restoration PASS.');
      await page.getByRole('navigation', { name: 'Điều hướng nhanh trên điện thoại' }).getByRole('link', { name: 'Trang chủ' }).click();
      await page.getByRole('heading', { name: /Chào buổi/ }).waitFor({ state: 'visible', timeout: 10000 });
    }
    console.log(`${role}: GPS consent, in-zone check-in, denied permission help/retry PASS.`);
    await page.getByRole('navigation', { name: 'Điều hướng nhanh trên điện thoại' }).getByRole('link', { name: 'Trang chủ' }).click();
    await page.getByRole('heading', { name: /Chào buổi/ }).waitFor({ state: 'visible', timeout: 10000 });
    await page.getByRole('button', { name: 'Cá nhân hóa' }).click();
    const settings = page.locator('[aria-labelledby="widget-settings-title"]');
    const initialSaveNotice = failSave ? 'Chưa đồng bộ được' : 'Tùy chọn đã đồng bộ với tài khoản.';
    await page.getByRole('status').filter({ hasText: initialSaveNotice }).waitFor({ state: 'visible', timeout: 10000 });
    const payrollToggle = settings.getByLabel('Kỳ lương hiện tại', { exact: true });
    if (role === 'EMPLOYEE' && await payrollToggle.count()) throw new Error('Employee was shown a company payroll dashboard preference.');
    if (role === 'CEO' && await payrollToggle.count() !== 1) throw new Error(`CEO cannot customize the available company payroll widget (${await settings.innerText()}).`);
    if (role === 'MANAGER') await settings.getByRole('button', { name: 'Di chuyển Thông báo gần đây lên' }).click();
    const saveResponse = page.waitForResponse((response) => response.url().includes('/users/me/workspace-preferences') && response.request().method() === 'PUT', { timeout: 10000 });
    await settings.getByLabel('Mật độ').selectOption('COMPACT');
    const attendanceToggle = settings.getByLabel('Biểu đồ giờ công', { exact: true });
    await attendanceToggle.uncheck();
    const putResult = await saveResponse;
    if (failSave && putResult.status() !== 503) throw new Error(`${role} expected a simulated failed save, received ${putResult.status()}.`);
    if (!failSave && putResult.status() !== 200) throw new Error(`${role} preference save failed with ${putResult.status()}.`);
    if (failSave) await page.waitForFunction((id) => JSON.parse(localStorage.getItem(`peopleinsight-dashboard:${id}`) || '{}').syncPending === true, `workspace-${role.toLowerCase()}`);
    else await page.getByRole('status').filter({ hasText: 'Tùy chọn đã đồng bộ với tài khoản.' }).waitFor({ state: 'visible', timeout: 10000 });
    let savedLayout = preferences;
    if (failSave) {
      const local = await page.evaluate((id) => JSON.parse(localStorage.getItem(`peopleinsight-dashboard:${id}`) || '{}'), `workspace-${role.toLowerCase()}`);
      if (local.density !== 'COMPACT' || local.visibleWidgets.includes('attendanceChart') || local.syncPending !== true) throw new Error(`${role} local fallback did not retain unsynced changes: ${JSON.stringify(local)}`);
      savedLayout = local;
    } else if (preferences.density !== 'COMPACT' || preferences.visibleWidgets.includes('attendanceChart')) throw new Error(`${role} preferences were not saved through the account API: ${JSON.stringify(preferences)}`);
    if (role === 'MANAGER') {
      if (savedLayout.widgetOrder[0] !== 'notifications' || savedLayout.widgetOrder[1] !== 'payroll') throw new Error(`Manager could not reorder visible widgets around the hidden payroll slot: ${JSON.stringify(savedLayout.widgetOrder)}`);
      const renderedOrder = await page.locator('aside [data-dashboard-widget]').evaluateAll((items) => items.map((item) => ({ id: item.getAttribute('data-dashboard-widget'), order: Number(getComputedStyle(item).order) })).sort((a, b) => a.order - b.order).map((item) => item.id));
      if (renderedOrder.indexOf('notifications') > renderedOrder.indexOf('employeeHub')) throw new Error(`Visible dashboard did not render the selected order: ${renderedOrder.join(', ')}`);
    }
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: /Chào buổi/ }).waitFor({ state: 'visible', timeout: 15000 });
    if (role === 'CEO') {
      await page.getByRole('button', { name: 'Trình chiếu' }).click();
      await page.getByRole('heading', { name: 'Trung tâm điều hành' }).waitFor({ state: 'visible' });
      await page.getByText('Vị trí tuyển dụng mở', { exact: true }).waitFor({ state: 'visible' });
      await page.getByText('Dữ liệu cập nhật:', { exact: false }).waitFor({ state: 'visible' });
      if (await page.getByRole('heading', { name: /Chào buổi/ }).count() || await page.getByText('Công việc cần xử lý', { exact: true }).count()) throw new Error('Executive presentation exposed the personal dashboard or named approval queue.');
      await page.getByRole('button', { name: 'Tạo briefing' }).click();
      await page.getByText(/Danh sách tên phòng ban và người phụ trách được ẩn/).waitFor({ state: 'visible' });
      if ((await page.locator('main').last().innerText()).includes('SECRET MANAGER NAME')) throw new Error('Executive briefing exposed a department manager name.');
      for (const width of [390, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
        if (overflow) throw new Error(`Executive presentation overflowed at ${width}px.`);
      }
      await page.getByRole('button', { name: 'Thoát trình chiếu' }).click();
      await page.getByRole('heading', { name: /Chào buổi/ }).waitFor({ state: 'visible' });
      await page.setViewportSize({ width: 390, height: 844 });
      failLocationsRequests = true;
      await page.getByRole('navigation', { name: 'Điều hướng nhanh trên điện thoại' }).getByRole('link', { name: 'Chấm công' }).click();
      await page.getByText('Chưa tải được danh sách địa điểm.').waitFor({ state: 'visible', timeout: 10000 });
      if (await page.getByText('Chưa có địa điểm chấm công.').count()) throw new Error('Location API failure was presented as an empty location configuration.');
      failLocationsRequests = false;
      await page.getByRole('button', { name: 'Thử tải lại' }).click();
      await page.getByText('Văn phòng chấm công (1)').waitFor({ state: 'visible', timeout: 10000 });
      failAttendanceRequests = true;
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.getByRole('heading', { name: 'Điểm Danh & Ghi Nhận Công' }).waitFor({ state: 'visible', timeout: 15000 });
      await page.getByText('Chưa tải được trạng thái chấm công hôm nay.').waitFor({ state: 'visible', timeout: 10000 });
      await page.getByText('Không tải được nhật ký chấm công', { exact: false }).waitFor({ state: 'visible', timeout: 10000 });
      if (await page.getByText('Chưa có nhật ký chấm công nào được lưu trong hệ thống.').count()) throw new Error('Attendance history API failure was presented as a real no-record result.');
      failAttendanceRequests = false;
      await page.getByRole('button', { name: 'Thử tải lại' }).first().click();
      await page.getByText('Chưa có nhật ký chấm công nào được lưu trong hệ thống.').first().waitFor({ state: 'visible', timeout: 10000 });
      console.log('CEO: location/history empty, error, retry states remain distinct PASS.');
      await page.getByRole('navigation', { name: 'Điều hướng nhanh trên điện thoại' }).getByRole('link', { name: 'Trang chủ' }).click();
      await page.getByRole('heading', { name: /Chào buổi/ }).waitFor({ state: 'visible', timeout: 10000 });
    }
    await page.getByRole('button', { name: 'Cá nhân hóa' }).click();
    const reopenedSettings = page.locator('[aria-labelledby="widget-settings-title"]');
    await reopenedSettings.getByLabel('Mật độ').waitFor({ state: 'visible' });
    if (await reopenedSettings.getByLabel('Mật độ').inputValue() !== 'COMPACT' || await reopenedSettings.getByLabel('Biểu đồ giờ công', { exact: true }).isChecked()) throw new Error(`${role} layout preferences did not survive reload.`);
    if (role === 'EMPLOYEE' && await reopenedSettings.getByLabel('Kỳ lương hiện tại', { exact: true }).count()) throw new Error('Employee payroll preference became visible after reload.');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    if (overflow) throw new Error(`${role} dashboard settings overflowed at 390px.`);
    if (runtimeErrors.length) throw new Error(`${role} dashboard runtime errors: ${runtimeErrors.join('; ')}`);
    console.log(`${role}: ${failSave ? 'device-only fallback' : 'account sync'}, reload, role-filtered controls and 390px layout PASS.`);
    await page.close();
  }
  console.log('Workspace layout QA PASS.');
} finally {
  await browser.close();
  preview.kill();
}
