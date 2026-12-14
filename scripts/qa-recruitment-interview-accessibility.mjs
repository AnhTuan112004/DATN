import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previewUrl = 'http://127.0.0.1:4176';
const preview = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', '4176', '--strictPort'], {
  cwd: path.join(root, 'frontend'), stdio: 'ignore', windowsHide: true,
});
const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox', '--disable-gpu'] });
const candidate = {
  _id: 'qa-candidate', fullName: 'Nguyen Thi QA', email: 'candidate@example.test', phone: '0900000000',
  aiScore: 88, aiSummary: 'Kinh nghiệm phù hợp với vị trí.', status: 'APPLIED', appliedAt: '2026-12-12T00:00:00.000Z',
};
const scheduledDate = new Date();
scheduledDate.setDate(scheduledDate.getDate() + 5);
const scheduledDateKey = `${scheduledDate.getFullYear()}-${String(scheduledDate.getMonth() + 1).padStart(2, '0')}-${String(scheduledDate.getDate()).padStart(2, '0')}`;
const scheduledCandidate = {
  ...candidate,
  _id: 'qa-candidate-scheduled', fullName: 'Tran Minh Interview', email: 'interview@example.test', status: 'INTERVIEW',
  candidateResponse: { status: 'RESCHEDULE_REQUESTED', message: 'Vui lòng chuyển sang buổi chiều.' },
  interviewDetails: { interviewDate: scheduledDateKey, interviewTime: '10:30 AM', interviewLocation: 'Phòng họp QA', interviewType: 'Trực tiếp tại văn phòng', publicInterviewer: 'Trưởng nhóm sản phẩm' },
};
const suggestedDate = new Date();
suggestedDate.setDate(suggestedDate.getDate() + 3);
const suggestedDateKey = `${suggestedDate.getFullYear()}-${String(suggestedDate.getMonth() + 1).padStart(2, '0')}-${String(suggestedDate.getDate()).padStart(2, '0')}`;
const unscoredCandidate = {
  cvUrl: '/uploads/cvs/qa.pdf', projects: [{ name: 'Phân tích hành vi' }], summary: 'Ứng viên thử nghiệm',
  _id: 'qa-candidate-unscored', fullName: 'Applicant Needs Review', email: 'unscored@example.test', phone: '',
  aiScore: null, aiSummary: 'Chưa chấm điểm: vị trí chưa cấu hình kỹ năng yêu cầu. HR cần xem xét hồ sơ thủ công.',
  status: 'APPLIED', appliedAt: '2026-12-12T00:00:00.000Z',
};
const job = {
  _id: 'qa-job', title: 'Chuyên viên phân tích dữ liệu',
  departmentId: { _id: 'qa-department', name: 'Dữ liệu' },
  jobDescription: 'Vị trí kiểm tra giao diện.',
  requirements: { skills: ['SQL'], minYearsOfExp: 1, passingScore: 70 },
  status: 'OPEN', candidates: [candidate, scheduledCandidate, unscoredCandidate],
};
const runtimeErrors = [];

try {
  let ready = false;
  for (let attempt = 0; attempt < 75 && !ready; attempt += 1) {
    if (preview.exitCode !== null) throw new Error('Vite preview could not start on port 4176.');
    try { ready = (await fetch(previewUrl)).ok; } catch { await new Promise((resolve) => setTimeout(resolve, 200)); }
  }
  if (!ready) throw new Error('Timed out waiting for the production preview.');

  for (const viewport of [{ width: 360, height: 740 }, { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    const page = await browser.newPage({ viewport });
    let workDetails;
    let sentInvites = 0;
    let extracts = 0;
    page.on('pageerror', (error) => runtimeErrors.push(error.message));
    await page.route('**/api/**', async (route) => {
      const url = new URL(route.request().url());
      let data = [];
      if (url.pathname.endsWith('/auth/refresh')) data = { success: true, data: { accessToken: 'recruitment-interview-qa-token' } };
      else if (url.pathname.endsWith('/auth/me')) data = { success: true, data: { _id: 'qa-ceo', employeeCode: 'QA', fullName: 'Visual QA', email: 'qa@example.test', role: 'CEO', companyId: 'qa-company', isActive: true } };
      else if (url.pathname.endsWith('/recruitment/jobs')) data = { success: true, data: [{ ...job, workDetails }] };
      else if (url.pathname.endsWith('/cv-highlights')) {
        extracts++;
        if (extracts === 1) return route.fulfill({ status: 503, json: { success: false } });
        data = { success: true, data: { source: 'upload', excerpts: ['Xây dựng báo cáo dự án bằng SQL.'] } };
      }
      else if (url.pathname.endsWith('/status') && route.request().method() === 'PATCH') sentInvites++;
      else if (url.pathname.endsWith('/work-details')) {
        if (route.request().method() !== 'PATCH' || !url.pathname.endsWith('/jobs/' + job._id + '/work-details')) throw Error('Incorrect job patch');
        workDetails = route.request().postDataJSON();
        data = { success: true, data: { _id: job._id, workDetails } };
      }
      else if (url.pathname.endsWith('/interview-suggestions')) data = { success: true, data: { timezone: 'Asia/Ho_Chi_Minh', durationMinutes: 60, source: 'SAVED_INTERNAL_INTERVIEWS', suggestions: [{ date: suggestedDateKey, time: '02:00 PM', durationMinutes: 60 }] } };
      else if (url.pathname.endsWith('/departments/list')) data = { success: true, data: [{ _id: 'qa-department', name: 'Dữ liệu' }] };
      else if (url.pathname.endsWith('/notifications')) data = { success: true, unreadCount: 0, data: [
        { _id: 'qa-reply', type: 'INTERVIEW_RESPONSE', title: 'Đề nghị đổi lịch phỏng vấn', message: 'Mở hồ sơ để xem đề nghị.', createdAt: new Date().toISOString(), isRead: true,
          data: { jobId: job._id, candidateId: scheduledCandidate._id, needsAction: true } },
        { _id: 'qa-old', type: 'INTERVIEW_RESPONSE', title: 'Lịch đã lưu trữ', message: 'Mở hồ sơ để xem lịch.', createdAt: new Date().toISOString(), isRead: true,
          data: { jobId: job._id, candidateId: 'removed', needsAction: false } },
      ] };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(data) });
    });

    await page.goto(`${previewUrl}/recruitment`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Sửa thông tin công việc' }).click();
    await page.getByLabel('Hình thức làm việc').selectOption('REMOTE');
    await page.getByLabel('Nơi làm việc').fill('Việt Nam');
    await page.getByLabel('Cơ hội phát triển').fill('Học chuyên môn');
    await page.getByRole('button', { name: 'Lưu thông tin công việc' }).click();
    await page.getByText('Đã lưu thông tin công việc.').waitFor();
    await page.reload();
    await page.getByText('Từ xa · Việt Nam').waitFor();
    await page.getByText('Học chuyên môn').waitFor();
    console.log(viewport.width, 'Recruiter work details PATCH and reload PASS');
    const openUnscoredReview = page.getByRole('button', { name: 'Xem chi tiết hồ sơ Applicant Needs Review' });
    await openUnscoredReview.focus();
    await page.keyboard.press('Enter');
    const scoreDetails = page.getByRole('dialog', { name: 'Applicant Needs Review' });
    await scoreDetails.getByText('Chưa chấm', { exact: true }).waitFor({ state: 'visible' });
    await scoreDetails.getByText('Chưa đủ dữ liệu', { exact: true }).waitFor({ state: 'visible' });
    if (await scoreDetails.getByText('Nên tuyển dụng', { exact: true }).count()) throw new Error('An unscored application was given a hiring recommendation.');
    if (await page.evaluate(() => document.activeElement?.getAttribute('aria-label')) !== 'Đóng chi tiết ứng viên') throw new Error('Candidate review dialog did not move focus to its close control.');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement?.getAttribute('aria-label')) !== 'Đóng chi tiết ứng viên') throw new Error('Candidate review dialog did not trap keyboard focus.');
    await page.keyboard.press('Escape');
    await scoreDetails.waitFor({ state: 'hidden' });
    if (await page.evaluate(() => document.activeElement?.getAttribute('aria-label')) !== 'Xem chi tiết hồ sơ Applicant Needs Review') throw new Error('Closing candidate review did not restore focus to its opener.');
    await openUnscoredReview.click();
    const reviewForPeopleAI = page.getByRole('dialog', { name: 'Applicant Needs Review' });
    await reviewForPeopleAI.waitFor({ state: 'visible' });
    const brief = reviewForPeopleAI.getByRole('region', { name: 'Chuẩn bị phỏng vấn' });
    await brief.getByText(/Trong dự án “Phân tích hành vi”/).waitFor();
    if (extracts) throw Error('CV should only be read on request');
    await brief.getByRole('button', { name: 'Trích ý chính từ CV' }).click();
    await brief.getByRole('button', { name: 'Thử đọc lại CV' }).click();
    await brief.getByText(/Xây dựng báo cáo dự án bằng SQL/).waitFor();
    await reviewForPeopleAI.getByRole('button', { name: 'Hỏi PeopleAI về cách đọc thang so khớp từ khóa' }).click();
    await reviewForPeopleAI.waitFor({ state: 'hidden' });
    const peopleAI = page.getByRole('region', { name: 'Trợ lý PeopleAI' });
    const peopleAIInput = peopleAI.getByRole('textbox', { name: 'Nhập câu hỏi cho PeopleAI' });
    await peopleAIInput.waitFor({ state: 'visible' });
    const peopleAIDraft = await peopleAIInput.inputValue();
    if (!peopleAIDraft.includes('Không phân tích hồ sơ') || /Applicant Needs Review|unscored@example\.test/.test(peopleAIDraft)) throw new Error('PeopleAI screening prompt included candidate data or omitted the privacy boundary.');
    await peopleAI.getByRole('button', { name: 'Đóng trợ lý PeopleAI' }).click();
    await peopleAI.waitFor({ state: 'hidden' });
    console.log(`${viewport.width}px Candidate review: keyboard open, dialog title, focus trap, Escape close, focus restore and neutral unscored result pass.`);
    const scoringTrigger = page.getByRole('button', { name: 'Quy tắc so khớp từ khóa' });
    await scoringTrigger.click();
    const scoringDialog = page.getByRole('dialog', { name: 'Cách hệ thống so khớp từ khóa' });
    await scoringDialog.waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Đóng giải thích so khớp từ khóa');
    await page.keyboard.press('Escape');
    await scoringDialog.waitFor({ state: 'hidden' });
    if (!await scoringTrigger.evaluate((button) => button === document.activeElement)) throw new Error('Keyword matching explanation did not restore focus to its opener.');
    console.log(`${viewport.width}px keyword matching dialog is named and restores keyboard focus after Escape.`);
    const addApplicantTrigger = page.getByRole('button', { name: 'Thêm ứng viên', exact: true });
    await addApplicantTrigger.click();
    const addApplicantDialog = page.getByRole('dialog', { name: 'Thêm hồ sơ ứng viên nội bộ' });
    await addApplicantDialog.waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Đóng thêm hồ sơ ứng viên nội bộ');
    await page.keyboard.press('Escape');
    await addApplicantDialog.waitFor({ state: 'hidden' });
    if (!await addApplicantTrigger.evaluate((button) => button === document.activeElement)) throw new Error('Internal applicant dialog did not restore focus to its opener.');
    const createJobTrigger = page.getByRole('button', { name: 'Tạo tin tuyển dụng' });
    await createJobTrigger.click();
    const createJobDialog = page.getByRole('dialog', { name: 'Tạo Tin Tuyển Dụng Mới Thực Tế' });
    await createJobDialog.waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Đóng tạo tin tuyển dụng');
    await page.keyboard.press('Escape');
    await createJobDialog.waitFor({ state: 'hidden' });
    if (!await createJobTrigger.evaluate((button) => button === document.activeElement)) throw new Error('Create job dialog did not restore focus to its opener.');
    console.log(`${viewport.width}px internal applicant/create job dialogs are named and restore keyboard focus after Escape.`);
    if (viewport.width >= 768) {
      await page.getByRole('button', { name: 'Bảng', exact: true }).click();
      const openTableReview = page.getByRole('button', { name: 'Xem chi tiết hồ sơ Applicant Needs Review' });
      await openTableReview.focus();
      await page.keyboard.press('Enter');
      const tableScoreDetails = page.getByRole('dialog', { name: 'Applicant Needs Review' });
      await tableScoreDetails.waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
      await tableScoreDetails.waitFor({ state: 'hidden' });
      if (await page.evaluate(() => document.activeElement?.getAttribute('aria-label')) !== 'Xem chi tiết hồ sơ Applicant Needs Review') throw new Error('Table candidate detail button did not restore focus after close.');
      console.log(`${viewport.width}px Candidate table detail also opens by keyboard and restores focus.`);
    }
    const interviewView = page.getByRole('button', { name: 'Phỏng vấn', exact: true });
    await interviewView.waitFor({ state: 'visible', timeout: 15000 });
    await interviewView.click();
    const hub = page.getByRole('heading', { name: 'Interview Hub' });
    await hub.waitFor({ state: 'visible', timeout: 15000 });
    const scheduledDayLabel = `${scheduledDate.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, 1 lịch phỏng vấn`;
    await page.getByRole('button', { name: scheduledDayLabel }).click();
    await page.getByRole('button', { name: /Tran Minh Interview/ }).waitFor({ state: 'visible' });
    await page.getByRole('button', { name: 'Xem danh sách lịch' }).click();
    const scheduledEvent = page.getByRole('button', { name: /Tran Minh Interview/ });
    await scheduledEvent.waitFor({ state: 'visible' });
    await scheduledEvent.click();
    const candidateDetails = page.getByRole('dialog').filter({ hasText: 'Tran Minh Interview' });
    const [hrCalendarDownload] = await Promise.all([
      page.waitForEvent('download'),
      candidateDetails.getByRole('button', { name: 'Tải lịch .ics' }).click(),
    ]);
    const hrCalendarText = await fs.readFile(await hrCalendarDownload.path(), 'utf8');
    if (!hrCalendarText.replace(/\r\n[ \t]/g, '').includes('Người phỏng vấn: Trưởng nhóm sản phẩm')) throw new Error('Missing interviewer in HR calendar');
    if (!hrCalendarText.includes(`DTSTART:${scheduledDateKey.replace(/-/g, '')}T033000Z`)) throw new Error('HR Interview Hub exported the wrong Vietnam local interview time.');
    await candidateDetails.getByText('Vui lòng chuyển sang buổi chiều.').waitFor();
    await candidateDetails.getByRole('button', { name: 'Đổi lịch phỏng vấn' }).click();
    const edit = page.getByRole('dialog', { name: /Lên lịch/ });
    await edit.getByText(/Vui lòng chuyển sang buổi chiều/).waitFor();
    if (await edit.locator('#interview-date').inputValue() !== scheduledDateKey ||
        await edit.locator('#interview-location').inputValue() !== 'Phòng họp QA') throw new Error('Reschedule did not start from the current appointment.');
    await edit.locator('#interview-location').fill('Phòng thử nghiệm');
    if (await edit.getByLabel(/Người phỏng vấn/).inputValue() !== 'Trưởng nhóm sản phẩm') throw new Error('Interviewer missing on reschedule');
    await page.keyboard.press('Escape');
    await edit.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label')?.includes('Tran Minh Interview'));
    const calendarLayout = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
    if (calendarLayout.document > viewport.width) throw new Error(`Interview Hub overflows at ${viewport.width}px: ${JSON.stringify(calendarLayout)}`);
    await page.getByRole('button', { name: 'Kanban' }).click();
    const inviteButton = page.getByRole('button', { name: 'Mời PV' }).first();
    await inviteButton.waitFor({ state: 'visible', timeout: 15000 });
    await inviteButton.click();
    await page.waitForTimeout(500);
    const dialog = page.getByRole('dialog', { name: /L\u00ean l\u1ecbch/ });
    await dialog.waitFor({ state: 'visible' });
    const dateInput = dialog.locator('#interview-date');
    if (await dialog.getByLabel(/Người phỏng vấn/).inputValue()) throw new Error('Previous interviewer carried over');
    if (await dialog.locator('#interview-location').inputValue()) throw new Error('Previous interview location carried over to another candidate.');
    const labels = await dialog.locator('input, select, textarea').evaluateAll((fields) => fields.map((field) => ({ id: field.id, labelCount: field.labels?.length || 0 })));
    const expectedIds = ['interview-date', 'interview-time', 'interview-type', 'interview-location', 'interview-public-name', 'interview-notes'];
    if (labels.length !== expectedIds.length || expectedIds.some(id => !labels.some(field => field.id === id && field.labelCount === 1))) {
      throw new Error(`Interview fields or labels do not match: ${JSON.stringify(labels)}`);
    }
    if (await page.evaluate(() => document.activeElement?.id) !== 'interview-date') throw new Error('Opening interview scheduling did not focus the first form field.');
    const tomorrow = new Date();
    const today = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const expectedTomorrow = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;
    const expectedToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    if (await dateInput.inputValue() !== expectedTomorrow || await dateInput.getAttribute('min') !== expectedToday) throw new Error(`Interview date default or minimum is incorrect: ${JSON.stringify({ value: await dateInput.inputValue(), min: await dateInput.getAttribute('min'), expectedToday, expectedTomorrow })}`);
    const suggestedSlot = dialog.getByRole('button', { name: /02:00 PM/ });
    await suggestedSlot.waitFor({ state: 'visible' });
    await suggestedSlot.click();
    if (await dateInput.inputValue() !== suggestedDateKey || await dialog.locator('#interview-time').inputValue() !== '02:00 PM') throw new Error('Choosing a suggested interview slot did not update its date and time.');
    if (!await dialog.getByText(/Lịch ngoài PeopleInsight chưa được đồng bộ/).count()) throw new Error('Interview schedule suggestions do not disclose that external calendars are not synced.');
    await dialog.locator('#interview-notes').fill('Ghi chú của HR');
    await dialog.getByText('PeopleAI · Soạn và xem trước thư mời').click();
    await dialog.getByRole('button', { name: 'Thêm vào hướng dẫn' }).click();
    const preview = dialog.getByRole('group', { name: 'Nội dung thư dự kiến' });
    await preview.getByText(/Ghi chú của HR.*SQL/s).waitFor();
    if (sentInvites || (await preview.innerText()).includes('Ứng viên thử nghiệm')) throw Error('Review must stay private and never submit a draft');
    await dialog.getByText('PeopleAI · Soạn và xem trước thư mời').click();
    console.log(viewport.width, 'On-demand CV retry, interview questions and invitation preview PASS');
    await dateInput.focus();
    await page.keyboard.press('Shift+Tab');
    if (!await suggestedSlot.evaluate((element) => element === document.activeElement)) throw new Error('Shift+Tab did not move from the date field to the suggested-slot control.');
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement?.id) !== 'interview-date') throw new Error('Tab did not return from suggested slots to the date field.');
    await dialog.locator('button').first().focus();
    await page.keyboard.press('Shift+Tab');
    if (!await dialog.locator('button[type="submit"]').evaluate((element) => element === document.activeElement)) throw new Error('Shift+Tab did not wrap to the last dialog control.');
    await page.keyboard.press('Tab');
    if (!await dialog.locator('button').first().evaluate((element) => element === document.activeElement)) throw new Error('Tab did not wrap to the first dialog control.');
    await page.keyboard.press('Tab');
    if (!await suggestedSlot.evaluate((element) => element === document.activeElement)) throw new Error('Tab did not continue to the suggested-slot control inside the dialog.');
    const layout = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
    if (layout.document > viewport.width) throw new Error(`Interview dialog overflows at ${viewport.width}px: ${JSON.stringify(layout)}`);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    if (!await inviteButton.evaluate((element) => element === document.activeElement)) throw new Error('Closing interview dialog did not return focus to its opener.');
    const bell = page.getByRole('button', { name: 'Mở thông báo', exact: true });
    await bell.click();
    await page.getByRole('button', { name: 'Cần xử lý', exact: true }).click();
    if (await page.getByText('Lịch đã lưu trữ').count()) throw new Error('Non-actionable reply visible in action filter.');
    await page.getByRole('button', { name: /Đề nghị đổi lịch phỏng vấn/ }).press('Enter');
    await candidateDetails.getByText('Vui lòng chuyển sang buổi chiều.').waitFor();
    await page.keyboard.press('Escape');
    await candidateDetails.waitFor({ state: 'hidden' });
    await bell.click();
    await page.getByRole('button', { name: 'Tuyển dụng', exact: true, pressed: false }).click();
    await page.getByRole('button', { name: /Lịch đã lưu trữ/ }).click();
    await page.getByRole('alert').filter({ hasText: 'Hồ sơ trong thông báo không còn khả dụng' }).waitFor();
    if (await page.getByRole('dialog').count()) throw new Error('Stale notification opened an unrelated record.');
    console.log(`${viewport.width}px Inbox to Interview Hub: keyboard selection and missing candidate PASS.`);
    console.log(`${viewport.width}px Interview Hub calendar/agenda and scheduling dialog: event selection, associated labels, local tomorrow default, focus trap/restoration, no horizontal overflow.`);
    await page.close();
  }
  if (runtimeErrors.length) throw new Error(`Browser runtime errors: ${runtimeErrors.join('; ')}`);
  console.log('Recruitment interview accessibility QA PASS.');
} finally {
  await browser.close();
  preview.kill();
}
