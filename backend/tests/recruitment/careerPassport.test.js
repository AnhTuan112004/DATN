import request from 'supertest';
import mongoose from 'mongoose';
import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { config } from '../../src/config/env.js';
import { Company } from '../../src/models/Company.js';
import { Department } from '../../src/models/Department.js';
import { JobPosting } from '../../src/models/JobPosting.js';
import { tenantStore } from '../../src/plugins/tenantPlugin.js';
import { CvParserService } from '../../src/services/cvParserService.js';
import { RecruitmentService } from '../../src/services/recruitmentService.js';
import { EmailService } from '../../src/services/emailService.js';

describe('Candidate Career Passport', () => {
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const email = `passport.${suffix}@test.invalid`;
  let app; let company; let department; let job; let candidate; let cookie;

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) await mongoose.connect(config.mongodb.uri);
    app = createApp();
    company = await Company.create({ name: 'Career Passport Test', code: `CP_${suffix}` });
    await tenantStore.run({ companyId: company._id.toString() }, async () => {
      department = await Department.create({ companyId: company._id, name: 'Tuyển dụng', code: `HR_${suffix}` });
      job = await JobPosting.create({
        companyId: company._id, title: 'Product Designer', departmentId: department._id,
        jobDescription: 'Thiết kế sản phẩm số.', requirements: { skills: ['Figma', 'SQL'] }, status: 'OPEN',
        candidates: [{ fullName: 'Ứng viên kiểm thử', email, cvUrl: 'https://files.example.test/cv.pdf' }],
      });
      candidate = job.candidates[0];
    });
    const token = jwt.sign({ tokenType: 'candidate_portal', companyId: company._id.toString(), candidateId: candidate._id.toString(), email }, config.jwt.accessSecret, { expiresIn: '1h' });
    cookie = `candidatePortalToken=${token}`;
  });

  afterAll(async () => {
    if (company?._id) {
      await tenantStore.run({ companyId: company._id.toString() }, async () => {
        await JobPosting.deleteMany({ companyId: company._id });
        await Department.deleteMany({ companyId: company._id });
      });
      await Company.deleteOne({ _id: company._id });
    }
    if (mongoose.connection.readyState !== 0) await mongoose.connection.close();
  });

  it('scopes passport reads, CV downloads and edits to the company even with the same email', async () => {
    const other = jwt.sign({ tokenType: 'candidate_portal', companyId: new mongoose.Types.ObjectId().toString(), candidateId: candidate.id, email }, config.jwt.accessSecret, { expiresIn: '1h' });
    const otherCookie = 'candidatePortalToken=' + other;
    const base = '/api/recruitment/public/portal/applications';
    const route = base + '/' + job.id + '/' + candidate.id;
    const listed = await request(app).get(base).set('Cookie', otherCookie).expect(200);
    expect(listed.body.data).toEqual([]);
    await request(app).get(route + '/cv').set('Cookie', otherCookie).expect(404);
    await request(app).patch(route + '/profile').set('Cookie', otherCookie).send({ summary: 'Not permitted' }).expect(404);
    await expect(JobPosting.findById(job.id).exec()).rejects.toThrow('Missing tenant context');
  });

  it('restricts CV extracts to recruiters, avoids external links and returns only short source excerpts', async () => {
    const read = (role, companyId = company.id) => request(app)
      .get('/api/recruitment/jobs/' + job.id + '/candidates/' + candidate.id + '/cv-highlights')
      .set('Authorization', 'Bearer ' + jwt.sign({ userId: new mongoose.Types.ObjectId().toString(), companyId, role }, config.jwt.accessSecret, { expiresIn: '1h' }));
    for (const role of ['MANAGER', 'EMPLOYEE']) await read(role).expect(403);
    await read('HR_MANAGER', new mongoose.Types.ObjectId().toString()).expect(404);
    const external = await read('CEO').expect(200);
    expect(external.headers['cache-control']).toContain('no-store');
    expect(external.body.data).toEqual({ source: 'external', excerpts: [] });
    const file = jest.spyOn(RecruitmentService, 'getCandidateCvResource').mockResolvedValue({ filePath: 'package.json', filename: 'cv.pdf' });
    const parse = jest.spyOn(CvParserService, 'parseCvBuffer').mockResolvedValue({
      text: 'Kinh nghiệm liên hệ user@test.invalid\nThiết kế giao diện ứng dụng nội bộ.\nThiết kế giao diện ứng dụng nội bộ.\nDự án phân tích thị trường.\nSố điện thoại quản lý 0912345678',
    });
    try {
      const result = await read('HR_MANAGER').expect(200);
      expect(result.body.data.excerpts).toEqual(['Thiết kế giao diện ứng dụng nội bộ.', 'Dự án phân tích thị trường.']);
    } finally { file.mockRestore(); parse.mockRestore(); }
  });

  it('restricts internal candidate records to CEO and HR roles', async () => {
    const tokenFor = (role) => jwt.sign({
      userId: new mongoose.Types.ObjectId().toString(),
      companyId: company._id.toString(),
      role,
    }, config.jwt.accessSecret, { expiresIn: '1h' });

    for (const role of ['CEO', 'HR_MANAGER']) {
      const response = await request(app).get('/api/recruitment/jobs')
        .set('Authorization', `Bearer ${tokenFor(role)}`);
      expect(response.status).toBe(200);
      expect(response.body.data[0].candidates[0].email).toBe(email);
    }

    for (const role of ['MANAGER', 'EMPLOYEE']) {
      const response = await request(app).get('/api/recruitment/jobs')
        .set('Authorization', `Bearer ${tokenFor(role)}`);
      expect(response.status).toBe(403);
    }
  });

  it('suggests non-overlapping internal interview slots only to CEO and HR', async () => {
    const tokenFor = (role) => jwt.sign({
      userId: new mongoose.Types.ObjectId().toString(), companyId: company._id.toString(), role,
    }, config.jwt.accessSecret, { expiresIn: '1h' });
    const route = `/api/recruitment/jobs/${job._id}/interview-suggestions`;
    const first = await request(app).get(route).set('Authorization', `Bearer ${tokenFor('HR_MANAGER')}`);
    expect(first.status).toBe(200);
    expect(first.body.data).toMatchObject({ timezone: 'Asia/Ho_Chi_Minh', durationMinutes: 60, source: 'SAVED_INTERNAL_INTERVIEWS' });
    expect(first.body.data.suggestions.length).toBeGreaterThan(0);

    const booked = first.body.data.suggestions[0];
    await tenantStore.run({ companyId: company._id.toString() }, () => JobPosting.create({
      companyId: company._id, title: 'Booked interview', departmentId: department._id,
      jobDescription: 'Test conflict prevention.', requirements: { skills: [] }, status: 'CLOSED',
      candidates: [{
        fullName: 'Đã có lịch', email: `booked.${suffix}@test.invalid`, cvUrl: 'https://files.example.test/booked.pdf', status: 'INTERVIEW',
        interviewDetails: { interviewDate: booked.date, interviewTime: booked.time },
      }],
    }));

    const afterBooking = await request(app).get(route).set('Authorization', `Bearer ${tokenFor('CEO')}`);
    expect(afterBooking.status).toBe(200);
    expect(afterBooking.body.data.suggestions).not.toContainEqual(booked);
    for (const suggestion of afterBooking.body.data.suggestions.filter((slot) => slot.date === booked.date)) {
      const timeInMinutes = (value) => {
        const match = value.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
        const hour = Number(match[1]) % 12 + (match[3].toUpperCase() === 'PM' ? 12 : 0);
        return hour * 60 + Number(match[2]);
      };
      const start = timeInMinutes(suggestion.time);
      const bookedStart = timeInMinutes(booked.time);
      expect(start + 60 <= bookedStart || start >= bookedStart + 60).toBe(true);
    }

    await request(app).get(route).set('Authorization', `Bearer ${tokenFor('MANAGER')}`).expect(403);
  });

  it('saves and returns experience and portfolio projects only through the verified candidate session', async () => {
    const saved = await request(app)
      .patch(`/api/recruitment/public/portal/applications/${job._id}/${candidate._id}/profile`)
      .set('Cookie', cookie)
      .send({
        fullName: 'Ứng viên kiểm thử', phone: '0900000000', summary: 'Thiết kế sản phẩm nhân sự.',
        skills: ['UX Research'], portfolioUrl: 'https://portfolio.example.test',
        portfolioLinks: [
          { label: 'GitHub', type: 'GITHUB', url: 'https://github.com/example' },
          { label: 'Video giới thiệu', type: 'VIDEO', url: 'https://video.example.test/demo' },
        ],
        experience: [{ organization: 'Công ty A', title: 'Product Designer', startDate: '2022', endDate: '2025', description: 'Thiết kế ứng dụng.' }],
        projects: [{ name: 'People app', description: 'Ứng dụng nhân sự.', url: 'https://project.example.test' }],
      });
    expect(saved.status).toBe(200);
    expect(saved.body.data.experience[0].organization).toBe('Công ty A');
    expect(saved.body.data.projects[0].name).toBe('People app');
    expect(saved.body.data.portfolioLinks).toEqual([
      { label: 'GitHub', type: 'GITHUB', url: 'https://github.com/example' },
      { label: 'Video giới thiệu', type: 'VIDEO', url: 'https://video.example.test/demo' },
    ]);
    expect(saved.body.data).not.toHaveProperty('portalAccessTokenHash');

    const listed = await request(app).get('/api/recruitment/public/portal/applications').set('Cookie', cookie);
    expect(listed.status).toBe(200);
    expect(listed.body.data[0].projects[0].url).toBe('https://project.example.test');
    expect(listed.body.data[0].portfolioLinks).toHaveLength(2);
  });

  it('records dated status transitions in the existing candidate subdocument and returns them to the verified portal', async () => {
    const updated = await tenantStore.run({ companyId: company._id.toString() }, () =>
      RecruitmentService.updateCandidateStatus(job._id, candidate._id, 'SCREENED'));
    expect(updated.statusHistory.map((event) => event.status)).toEqual(['APPLIED', 'SCREENED']);
    expect(new Date(updated.statusHistory[0].changedAt).getTime()).toBeLessThanOrEqual(new Date(updated.statusHistory[1].changedAt).getTime());

    const listed = await request(app).get('/api/recruitment/public/portal/applications').set('Cookie', cookie);
    expect(listed.status).toBe(200);
    expect(listed.body.data[0].statusHistory).toHaveLength(2);
    expect(listed.body.data[0].statusHistory[1].status).toBe('SCREENED');
    expect(listed.body.data[0].statusHistory[1].changedAt).toBeTruthy();
    expect(listed.body.data[0]).not.toHaveProperty('portalAccessTokenHash');
  });

  it('rejects unsafe project links and unauthenticated passport edits', async () => {
    const invalidLink = await request(app)
      .patch(`/api/recruitment/public/portal/applications/${job._id}/${candidate._id}/profile`)
      .set('Cookie', cookie)
      .send({ projects: [{ name: 'Bad link', description: '', url: 'javascript:alert(1)' }] });
    expect(invalidLink.status).toBe(400);

    const unauthenticated = await request(app)
      .patch(`/api/recruitment/public/portal/applications/${job._id}/${candidate._id}/profile`)
      .send({ projects: [{ name: 'Injected', description: '', url: '' }] });
    expect(unauthenticated.status).toBe(401);

    const unsafePortfolio = await request(app)
      .patch(`/api/recruitment/public/portal/applications/${job._id}/${candidate._id}/profile`)
      .set('Cookie', cookie)
      .send({ portfolioLinks: [{ label: 'Unsafe', type: 'OTHER', url: 'http://example.test' }] });
    expect(unsafePortfolio.status).toBe(400);

    const tooMany = await request(app)
      .patch(`/api/recruitment/public/portal/applications/${job._id}/${candidate._id}/profile`)
      .set('Cookie', cookie)
      .send({ portfolioLinks: Array.from({ length: 11 }, (_, index) => ({ label: `Link ${index}`, type: 'OTHER', url: `https://example.test/${index}` })) });
    expect(tooMany.status).toBe(400);
  });

  it('returns the persisted id and creates only one candidate for simultaneous submissions', async () => {
    const address = `parallel.${suffix}@test.invalid`;
    const apply = (email) => request(app).post(`/api/recruitment/public/jobs/${job._id}/apply`)
      .field('fullName', 'Ứng viên kiểm thử đồng thời')
      .field('email', email)
      .field('cvUrl', 'https://files.example.test/application.pdf');
    const responses = await Promise.all([apply(address), apply(address.toUpperCase())]);
    expect(responses.map(response => response.status).sort()).toEqual([201, 409]);
    const saved = await tenantStore.run({ companyId: company._id }, () => JobPosting.findById(job._id).lean().exec());
    const matches = saved.candidates.filter(item => item.email === address);
    expect(matches).toHaveLength(1);
    expect(responses.find(response => response.status === 201).body.data.candidateId).toBe(String(matches[0]._id));
  });

  it('stores candidate supplied portfolio references with public applications in the existing JobPosting subdocument', async () => {
    const application = await request(app)
      .post(`/api/recruitment/public/jobs/${job._id}/apply`)
      .field('fullName', 'Ứng viên portfolio')
      .field('email', `portfolio.${suffix}@test.invalid`)
      .field('cvUrl', 'https://files.example.test/portfolio-cv.pdf')
      .field('portfolioLinks', JSON.stringify([{ label: 'GitHub', type: 'GITHUB', url: 'https://github.com/example' }]))
      .expect(201);
    expect(application.body.success).toBe(true);
    const storedLinks = await tenantStore.run({ companyId: company._id.toString() }, async () => {
      const updated = await JobPosting.findById(job._id).lean();
      return updated.candidates.find((item) => item.email === `portfolio.${suffix}@test.invalid`)?.portfolioLinks;
    });
    expect(storedLinks).toEqual([{ label: 'GitHub', type: 'GITHUB', url: 'https://github.com/example' }]);
  });

  it('matches complete skill phrases without substring false positives and accent differences', async () => {
    const scoringJob = await tenantStore.run({ companyId: company._id.toString() }, () => JobPosting.create({
      companyId: company._id, title: 'Frontend Engineer', departmentId: department._id,
      jobDescription: 'Xây dựng giao diện web.', requirements: { skills: ['C', 'C++', 'Vue.js', 'Tư duy phản biện'], passingScore: 70 }, status: 'OPEN',
    }));
    const response = await request(app)
      .post(`/api/recruitment/public/jobs/${scoringJob._id}/apply`)
      .field('fullName', 'Ứng viên so khớp')
      .field('email', `matching.${suffix}@test.invalid`)
      .field('cvUrl', 'https://files.example.test/matching.pdf')
      .field('summary', 'I build C++ and Vue.js products and use tu duy phan bien in my work.')
      .expect(201);

    expect(response.body.data.aiScore).toBe(75);
    expect(response.body.data.decision).toBe('ACCEPTED');
    const saved = await tenantStore.run({ companyId: company._id.toString() }, async () => JobPosting.findById(scoringJob._id).lean());
    const scored = saved.candidates[0];
    expect(scored.aiScreening.matchedSkills).toEqual(['C++', 'Vue.js', 'Tư duy phản biện']);
    expect(scored.aiScreening.missingSkills).toEqual(['C']);
    expect(scored.aiSummary).toMatch(/So khớp từ khóa/);
    expect(scored.aiSummary).toMatch(/không xác nhận năng lực/i);
  });

  it('does not invent a match score or automatically screen when a job has no configured skills', async () => {
    const unconfiguredJob = await tenantStore.run({ companyId: company._id.toString() }, () => JobPosting.create({
      companyId: company._id, title: 'General role', departmentId: department._id,
      jobDescription: 'Vị trí chưa cấu hình kỹ năng.', requirements: { skills: [], passingScore: 70 }, status: 'OPEN',
    }));
    const response = await request(app)
      .post(`/api/recruitment/public/jobs/${unconfiguredJob._id}/apply`)
      .field('fullName', 'Ứng viên thiếu tiêu chí')
      .field('email', `unconfigured.${suffix}@test.invalid`)
      .field('cvUrl', 'https://files.example.test/unconfigured.pdf')
      .expect(201);

    expect(response.body.data.aiScore).toBeNull();
    expect(response.body.data.decision).toBe('NEEDS_REVIEW');
    expect(response.body.data.status).toBe('APPLIED');
    const saved = await tenantStore.run({ companyId: company._id.toString() }, async () => JobPosting.findById(unconfiguredJob._id).lean());
    expect(saved.candidates[0].aiScreening.score).toBeNull();
    expect(saved.candidates[0].statusHistory.map((event) => event.status)).toEqual(['APPLIED']);
    expect(saved.candidates[0].aiSummary).toMatch(/chưa cấu hình kỹ năng/i);
  });

  it('rejects unsupported and falsely named CV uploads before extracting candidate data', async () => {
    const unsupported = await request(app)
      .post(`/api/recruitment/public/jobs/${job._id}/smart-fill`)
      .attach('cvFile', Buffer.from('not a CV'), { filename: 'cv.txt', contentType: 'text/plain' });
    expect(unsupported.status).toBe(400);

    const falsePdf = await request(app)
      .post(`/api/recruitment/public/jobs/${job._id}/smart-fill`)
      .attach('cvFile', Buffer.from('not a PDF'), { filename: 'cv.pdf', contentType: 'application/pdf' });
    expect(falsePdf.status).toBe(400);
    expect(falsePdf.body.error).toMatch(/không khớp định dạng/i);
  });

  it('supports legacy interview replies, resets answers on reschedule and reports actual mail delivery', async () => {
    const legacy = await tenantStore.run({ companyId: company.id }, () => JobPosting.create({
      companyId: company.id, departmentId: department.id, title: 'Legacy interview', jobDescription: 'QA',
      candidates: [{ email, fullName: 'Ứng viên', status: 'INTERVIEW', cvUrl: 'https://files.example.test/cv.pdf',
        interviewDetails: { interviewDate: '2030-04-10', interviewTime: '10:30 AM' } }],
    }));
    const id = legacy.candidates[0].id;
    const reply = payload => request(app).patch(`/api/recruitment/public/portal/applications/${legacy.id}/${id}/interview-response`)
      .set('Cookie', cookie).send(payload);
    await reply({ response: 'ACCEPTED' }).expect(200);
    const mail = jest.spyOn(EmailService, 'sendInterviewInvitationEmail')
      .mockResolvedValueOnce({ sentRealEmail: false }).mockResolvedValueOnce({ sentRealEmail: true });
    const hr = jwt.sign({ userId: new mongoose.Types.ObjectId().toString(), companyId: company.id, role: 'HR_MANAGER' },
      config.jwt.accessSecret, { expiresIn: '1h' });
    const invite = (date, publicInterviewer) => request(app).patch(`/api/recruitment/jobs/${legacy.id}/candidates/${id}/status`)
      .set('Authorization', `Bearer ${hr}`).send({ status: 'INTERVIEW', interviewDetails: { interviewDate: date, interviewTime: '10:30 AM', publicInterviewer } });
    try {
      await invite('2030-04-11', 'A'.repeat(121)).expect(400);
      expect(mail).not.toHaveBeenCalled();
      const changed = await invite('2030-04-11').expect(200);
      expect(mail.mock.calls[0][0].interviewerName).toBe('');
      expect(changed.body.data.invitationSent).toBe(false);
      expect(changed.body.message).toContain('chưa gửi được email');
      expect(changed.body.data.candidateResponse.status).toBe('PENDING');
      await reply({ response: 'ACCEPTED', scheduledAt: null }).expect(409);
      await reply({ response: 'RESCHEDULE_REQUESTED', message: 'Hẹn ngày khác' }).expect(200);
      const next = await invite('2030-04-12', '  Trưởng nhóm sản phẩm  ').expect(200);
      expect(mail.mock.calls[1][0].interviewerName).toBe('Trưởng nhóm sản phẩm');
      expect(next.body.data.invitationSent).toBe(true);
      expect(next.body.data.candidateResponse).toMatchObject({ status: 'PENDING', message: '', respondedAt: null });
      await reply({ response: 'ACCEPTED', scheduledAt: changed.body.data.interviewDetails.scheduledAt }).expect(409);
      const accepted = await reply({ response: 'ACCEPTED', scheduledAt: next.body.data.interviewDetails.scheduledAt }).expect(200);
      expect(accepted.body.data.interviewDetails.publicInterviewer).toBe('Trưởng nhóm sản phẩm');
      expect(accepted.body.data.interviewDetails).not.toHaveProperty('scheduledBy');
    } finally { mail.mockRestore(); }
  });

  it('returns reviewed keyword suggestions without storing or returning the CV text', async () => {
    const readCandidates = () => tenantStore.run({ companyId: company.id }, async () =>
      (await JobPosting.findById(job._id).select('candidates').lean()).candidates);
    const before = await readCandidates();
    const parseSpy = jest.spyOn(CvParserService, 'parseCvBuffer').mockResolvedValue({
      text: 'NGUYEN ANH TU\nProduct designer with Figma and SQL experience and a long enough professional profile.',
      email: 'tu@example.test', phone: '0900000000',
    });
    try {
      const response = await request(app)
        .post(`/api/recruitment/public/jobs/${job._id}/smart-fill`)
        .attach('cvFile', Buffer.from('%PDF-1.4 test file body'), { filename: 'candidate.pdf', contentType: 'application/pdf' });

      expect(response.status).toBe(200);
      expect(parseSpy).toHaveBeenCalledWith(expect.any(Buffer), 'candidate.pdf', { suppressErrors: true });
      expect(response.body.data.suggestions).toEqual({
        fullName: 'NGUYEN ANH TU', email: 'tu@example.test', phone: '0900000000', skills: ['Figma', 'SQL'],
      });
      expect(response.body.data.reviewRequired).toBe(true);
      expect(response.body.data.matchingMode).toBe('KEYWORD');
      expect(response.body.data).not.toHaveProperty('text');
      expect(JSON.stringify(response.body)).not.toContain('long enough professional profile');
      expect(await readCandidates()).toEqual(before);
    } finally {
      parseSpy.mockRestore();
    }
  });
});
