import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { config } from '../../src/config/env.js';
import { ROLES } from '../../src/config/constants.js';
import { Company } from '../../src/models/Company.js';
import { User } from '../../src/models/User.js';
import { tenantStore } from '../../src/plugins/tenantPlugin.js';

describe('Workspace preferences account and tenant scope', () => {
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  let app;
  let company;
  let user;
  let adminToken;
  let token;

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) await mongoose.connect(config.mongodb.uri);
    app = createApp();
    const currentYear = new Date().getFullYear();
    company = await Company.create({
      name: 'Workspace Preferences Test',
      code: `COMP_WP_${suffix}`,
      settings: {
        holidays: [{ date: `${currentYear}-12-31`, name: 'Ngày nghỉ kiểm thử' }],
        careerContent: { newsArticles: [
          { title: 'Tin đã duyệt', slug: `approved-${suffix.toLowerCase()}`, category: 'Tin công ty', excerpt: 'Nội dung đã được phê duyệt công khai.', body: 'Bản tin đã được doanh nghiệp duyệt để nhân viên đọc.', status: 'PUBLISHED', publishedAt: new Date() },
          { title: 'Tin nháp', slug: `draft-${suffix.toLowerCase()}`, category: 'Tin công ty', excerpt: 'Nội dung vẫn đang chờ được duyệt.', body: 'Bài viết nháp không được phép xuất hiện trong Employee Hub.', status: 'DRAFT' },
        ] },
        employeeHub: {
          events: [
            { id: `event-${suffix}`, title: 'Town Hall đã duyệt', description: 'Cập nhật nội bộ', imageUrl: 'https://res.cloudinary.com/test/event.webp', startsAt: new Date(Date.now() + 86400000), published: true },
            { id: `draft-${suffix}`, title: 'Sự kiện nháp', startsAt: new Date(Date.now() + 172800000), published: false },
          ],
          onboardingGuides: [
            { id: `guide-${suffix}`, title: 'Sổ tay nhân viên', description: 'Hướng dẫn hội nhập', url: 'https://example.test/handbook', imageUrl: 'https://res.cloudinary.com/test/handbook.webp', order: 1, published: true },
            { id: `draft-guide-${suffix}`, title: 'Bản nháp', url: 'https://example.test/draft', order: 2, published: false },
          ],
        },
      },
    });
    await tenantStore.run({ companyId: company._id.toString() }, async () => {
      user = await User.create({
        companyId: company._id,
        employeeCode: `WP${suffix}`,
        fullName: 'Workspace Test User',
        email: `workspace.${suffix}@test.invalid`,
        passwordHash: 'test-hash',
        role: ROLES.EMPLOYEE,
      });
    });
    token = jwt.sign({ userId: user._id.toString(), companyId: company._id.toString(), role: user.role }, config.jwt.accessSecret, { expiresIn: '1h' });
    const hrUser = await tenantStore.run({ companyId: company._id.toString() }, async () => await User.create({
      companyId: company._id, employeeCode: `WPHR${suffix}`, fullName: 'Workspace HR',
      email: `workspace.hr.${suffix}@test.invalid`, passwordHash: 'test-hash', role: ROLES.HR_MANAGER,
    }));
    adminToken = jwt.sign({ userId: hrUser._id.toString(), companyId: company._id.toString(), role: hrUser.role }, config.jwt.accessSecret, { expiresIn: '1h' });
  });

  afterAll(async () => {
    if (company?._id) {
      await tenantStore.run({ companyId: company._id.toString() }, async () => { await User.deleteMany({ companyId: company._id }); });
      await Company.deleteOne({ _id: company._id });
    }
    if (mongoose.connection.readyState !== 0) await mongoose.connection.close();
  });

  it('reads defaults and saves layout, density, visibility, order and favorites for the signed-in account', async () => {
    const initial = await request(app).get('/api/users/me/workspace-preferences').set('Authorization', `Bearer ${token}`);
    expect(initial.status).toBe(200);
    expect(initial.body.data.density).toBe('COMFORTABLE');
    expect(initial.body.data.visibleWidgets).toContain('employeeHub');

    const preferences = {
      density: 'COMPACT',
      visibleWidgets: ['employeeHub', 'assistant'],
      widgetOrder: ['assistant', 'employeeHub'],
      favoriteShortcuts: ['attendance', 'leave'],
    };
    const saved = await request(app).put('/api/users/me/workspace-preferences')
      .set('Authorization', `Bearer ${token}`)
      .send(preferences);
    expect(saved.status).toBe(200);
    expect(saved.body.data).toMatchObject(preferences);

    const stored = await tenantStore.run({ companyId: company._id.toString() }, async () => await User.findById(user._id).select('+workspacePreferences').lean());
    expect(stored.workspacePreferences).toMatchObject(preferences);
  });

  it('rejects unknown preferences and duplicate IDs', async () => {
    const invalid = await request(app).put('/api/users/me/workspace-preferences')
      .set('Authorization', `Bearer ${token}`)
      .send({ density: 'COMPACT', visibleWidgets: ['payroll', 'payroll'], widgetOrder: [], favoriteShortcuts: [], injected: true });
    expect(invalid.status).toBe(400);
  });

  it('returns only tenant-approved news and upcoming company holidays in the Employee Hub', async () => {
    const response = await request(app).get('/api/companies/employee-hub').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body.data.newsArticles.map((article) => article.title)).toContain('Tin đã duyệt');
    expect(response.body.data.newsArticles.map((article) => article.title)).not.toContain('Tin nháp');
    expect(response.body.data.holidays).toContainEqual({ date: `${new Date().getFullYear()}-12-31`, name: 'Ngày nghỉ kiểm thử' });
    expect(response.body.data.events.map((event) => event.title)).toEqual(['Town Hall đã duyệt']);
    expect(response.body.data.events[0].imageUrl).toBe('https://res.cloudinary.com/test/event.webp');
    expect(response.body.data.onboardingGuides.map((guide) => guide.title)).toEqual(['Sổ tay nhân viên']);
    expect(response.body.data.onboardingGuides[0].imageUrl).toBe('https://res.cloudinary.com/test/handbook.webp');
  });

  it('allows HR to manage events and onboarding drafts while employees cannot edit company content', async () => {
    const payload = {
      events: [{ id: `saved-${suffix}`, title: 'Ngày hội công ty', description: 'Gặp mặt toàn công ty', imageUrl: 'https://res.cloudinary.com/test/townhall.webp', startsAt: new Date(Date.now() + 7 * 86400000).toISOString(), endsAt: null, location: 'Hội trường', published: true }],
      onboardingGuides: [{ id: `saved-guide-${suffix}`, title: 'Quy trình ngày đầu', description: 'Các bước cần hoàn tất', url: 'https://example.test/day-one', imageUrl: 'https://res.cloudinary.com/test/day-one.webp', order: 0, published: true }],
    };
    const forbidden = await request(app).put('/api/companies/employee-hub/content').set('Authorization', `Bearer ${token}`).send(payload);
    expect(forbidden.status).toBe(403);

    const saved = await request(app).put('/api/companies/employee-hub/content').set('Authorization', `Bearer ${adminToken}`).send(payload);
    expect(saved.status).toBe(200);
    expect(saved.body.data.events[0].title).toBe('Ngày hội công ty');
    expect(saved.body.data.events[0].imageUrl).toBe('https://res.cloudinary.com/test/townhall.webp');
    expect(saved.body.data.onboardingGuides[0].title).toBe('Quy trình ngày đầu');
    expect(saved.body.data.onboardingGuides[0].imageUrl).toBe('https://res.cloudinary.com/test/day-one.webp');

    const invalid = await request(app).put('/api/companies/employee-hub/content').set('Authorization', `Bearer ${adminToken}`).send({
      events: [{ id: 'same', title: 'Sự kiện 1', startsAt: new Date(Date.now() + 1000), published: false }, { id: 'same', title: 'Sự kiện 2', startsAt: new Date(Date.now() + 2000), published: false }],
      onboardingGuides: [{ id: 'guide', title: 'Thiếu liên kết', url: '', published: true }],
    });
    expect(invalid.status).toBe(400);
  });

  it('publishes learning paths and keeps completion private to each account', async () => {
    const pathId = `learn_${suffix}`;
    const itemId = `lesson_${suffix}`;
    const saved = await request(app).put('/api/companies/employee-hub/content')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        events: [], onboardingGuides: [], surveys: [],
        learningPaths: [
          { id: pathId, title: 'Hội nhập nhân viên', description: 'Các nội dung dành cho tuần đầu.', category: 'Hội nhập', order: 0, published: true, items: [
            { id: itemId, title: 'Văn hóa và quy trình', description: 'Tìm hiểu các bước cơ bản.', url: 'https://example.test/learning/first-week', durationMinutes: 15, order: 0 },
          ] },
          { id: `draft_${suffix}`, title: 'Lộ trình nháp', order: 1, published: false, items: [] },
          ...Array.from({ length: 20 }, (_, i) => ({
            id: `extra_${i}`, title: `Đào tạo ${i}`, order: i + 2, published: true,
            items: [{ id: itemId, title: 'Tài liệu học', url: 'https://example.test/course', durationMinutes: 10 }],
          })),
        ],
      });
    expect(saved.status).toBe(200);

    const employeeHub = await request(app).get('/api/companies/employee-hub').set('Authorization', `Bearer ${token}`);
    expect(employeeHub.status).toBe(200);
    expect(employeeHub.body.data.learningPaths).toHaveLength(21);
    expect(employeeHub.body.data.learningPaths[20].id).toBe('extra_19');
    expect(employeeHub.body.data.learningPaths[0].items[0].completed).toBe(false);

    const completed = await request(app).patch('/api/companies/employee-hub/learning-progress')
      .set('Authorization', `Bearer ${token}`).send({ pathId, itemId, completed: true });
    expect(completed.status).toBe(200);
    const updatedHub = await request(app).get('/api/companies/employee-hub').set('Authorization', `Bearer ${token}`);
    expect(updatedHub.body.data.learningPaths[0].items[0].completed).toBe(true);

    const adminHub = await request(app).get('/api/companies/employee-hub').set('Authorization', `Bearer ${adminToken}`);
    expect(adminHub.body.data.learningPaths[0].items[0].completed).toBe(false);
    await request(app).patch('/api/companies/employee-hub/learning-progress')
      .set('Authorization', `Bearer ${token}`).send({ pathId, itemId, completed: true, userId: user._id.toString() }).expect(400);
    await request(app).patch('/api/companies/employee-hub/learning-progress')
      .set('Authorization', `Bearer ${token}`).send({ pathId: `draft_${suffix}`, itemId, completed: true }).expect(404);

    const storedUser = await tenantStore.run({ companyId: company._id.toString() }, async () => await User.findById(user._id).select('+completedLearningItems').lean());
    expect(storedUser.completedLearningItems).toContain(`${pathId}:${itemId}`);
    expect(updatedHub.body.data.learningPaths[20].items[0].completed).toBe(false);
    await request(app).patch('/api/companies/employee-hub/learning-progress')
      .set('Authorization', `Bearer ${token}`).send({ pathId, itemId, completed: false }).expect(200);
    const undone = await request(app).get('/api/companies/employee-hub').set('Authorization', `Bearer ${token}`);
    expect(undone.body.data.learningPaths[0].items[0].completed).toBe(false);
  });

  it('shows birthday celebrations only after the employee opts in, without exposing the birth year', async () => {
    const upcoming = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
    const birthday = `1990-${upcoming.slice(5)}`;
    const saved = await request(app).put('/api/users/me/celebration-preferences')
      .set('Authorization', `Bearer ${token}`)
      .send({ dateOfBirth: birthday, showBirthdayInHub: true, showWorkAnniversaryInHub: false });
    expect(saved.status).toBe(200);
    expect(saved.body.data.dateOfBirth).toBe(birthday);

    const hub = await request(app).get('/api/companies/employee-hub').set('Authorization', `Bearer ${token}`);
    expect(hub.status).toBe(200);
    const ownCelebration = hub.body.data.celebrations.find((item) => item.name === 'Workspace Test User');
    expect(ownCelebration).toMatchObject({ kind: 'BIRTHDAY', date: upcoming });
    expect(ownCelebration).not.toHaveProperty('dateOfBirth');

    const upcomingDate = new Date(`${upcoming}T00:00:00.000Z`);
    const hireDate = new Date(Date.UTC(upcomingDate.getUTCFullYear() - 3, upcomingDate.getUTCMonth(), upcomingDate.getUTCDate()));
    await tenantStore.run({ companyId: company._id.toString() }, async () => {
      await User.updateOne({ _id: user._id }, { $set: { hireDate } });
    });
    await request(app).put('/api/users/me/celebration-preferences')
      .set('Authorization', `Bearer ${token}`)
      .send({ dateOfBirth: birthday, showBirthdayInHub: false, showWorkAnniversaryInHub: true })
      .expect(200);
    const anniversaryHub = await request(app).get('/api/companies/employee-hub').set('Authorization', `Bearer ${token}`);
    expect(anniversaryHub.body.data.celebrations).toContainEqual(expect.objectContaining({
      name: 'Workspace Test User', kind: 'WORK_ANNIVERSARY', date: upcoming, label: 'Kỷ niệm 3 năm làm việc',
    }));
    expect(anniversaryHub.body.data.celebrations).not.toContainEqual(expect.objectContaining({ name: 'Workspace Test User', kind: 'BIRTHDAY' }));

    const disabled = await request(app).put('/api/users/me/celebration-preferences')
      .set('Authorization', `Bearer ${token}`)
      .send({ dateOfBirth: birthday, showBirthdayInHub: false, showWorkAnniversaryInHub: false });
    expect(disabled.status).toBe(200);
    const privateHub = await request(app).get('/api/companies/employee-hub').set('Authorization', `Bearer ${token}`);
    expect(privateHub.body.data.celebrations).not.toContainEqual(expect.objectContaining({ name: 'Workspace Test User', kind: 'BIRTHDAY' }));
    expect(privateHub.body.data.celebrations).not.toContainEqual(expect.objectContaining({ name: 'Workspace Test User', kind: 'WORK_ANNIVERSARY' }));
  });

  it('stores anonymous employee feedback without user, email, IP or exact-time fields and preserves it on CMS saves', async () => {
    const posted = await request(app).post('/api/companies/employee-hub/feedback')
      .set('Authorization', `Bearer ${token}`)
      .send({ category: 'IDEA', message: 'Thêm thời gian yên tĩnh để tập trung mỗi tuần.' });
    expect(posted.status).toBe(201);

    let adminData = await request(app).get('/api/companies/employee-hub/content').set('Authorization', `Bearer ${adminToken}`);
    expect(adminData.status).toBe(200);
    expect(adminData.body.data.anonymousFeedback).toHaveLength(1);
    expect(adminData.body.data.anonymousFeedback[0]).toMatchObject({ category: 'IDEA', message: 'Thêm thời gian yên tĩnh để tập trung mỗi tuần.' });
    expect(adminData.body.data.anonymousFeedback[0]).not.toHaveProperty('userId');
    expect(adminData.body.data.anonymousFeedback[0]).not.toHaveProperty('email');
    expect(adminData.body.data.anonymousFeedback[0]).not.toHaveProperty('ipAddress');
    expect(adminData.body.data.anonymousFeedback[0].receivedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    await request(app).put('/api/companies/employee-hub/content').set('Authorization', `Bearer ${adminToken}`).send({
      events: [], onboardingGuides: [],
    }).expect(200);
    const preservedLearning = await Company.findById(company._id).select('settings.employeeHub.learningPaths').lean();
    expect(preservedLearning.settings.employeeHub.learningPaths).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: `learn_${suffix}`, title: 'Hội nhập nhân viên' }),
    ]));
    adminData = await request(app).get('/api/companies/employee-hub/content').set('Authorization', `Bearer ${adminToken}`);
    expect(adminData.body.data.anonymousFeedback).toHaveLength(1);

    const stored = await Company.findById(company._id).select('settings.employeeHub.anonymousFeedback').lean();
    const entry = stored.settings.employeeHub.anonymousFeedback[0];
    expect(entry).not.toHaveProperty('userId');
    expect(entry).not.toHaveProperty('email');
    expect(entry).not.toHaveProperty('ipAddress');
    expect(entry).not.toHaveProperty('submittedAt');
  });

  it('stores survey votes as anonymous browser hashes and hides totals until five responses', async () => {
    const surveyId = `survey-${suffix}`;
    const closesAt = new Date(Date.now() + 3 * 86400000).toISOString();
    const configured = await request(app).put('/api/companies/employee-hub/content')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ events: [], onboardingGuides: [], surveys: [{
        id: surveyId, question: 'Chủ đề nào nên có trong buổi chia sẻ?',
        options: [{ id: 'ai', label: 'Ứng dụng AI' }, { id: 'wellbeing', label: 'Sức khỏe tinh thần' }],
        published: true, closesAt,
      }] });
    expect(configured.status).toBe(200);

    const voterAgents = Array.from({ length: 5 }, () => request.agent(app));
    const firstHub = await voterAgents[0].get('/api/companies/employee-hub').set('Authorization', `Bearer ${token}`);
    const firstSurvey = firstHub.body.data.surveys.find((survey) => survey.id === surveyId);
    expect(firstSurvey.hasVoted).toBe(false);
    expect(firstSurvey.resultsVisible).toBe(false);
    expect(firstSurvey.options[0].votes).toBeNull();

    for (const agent of voterAgents) {
      await agent.get('/api/companies/employee-hub').set('Authorization', `Bearer ${token}`);
      const vote = await agent.post(`/api/companies/employee-hub/surveys/${surveyId}/vote`)
        .set('Authorization', `Bearer ${token}`).send({ optionId: 'ai' });
      expect(vote.status).toBe(200);
    }
    const duplicateVote = await voterAgents[0].post(`/api/companies/employee-hub/surveys/${surveyId}/vote`)
      .set('Authorization', `Bearer ${token}`).send({ optionId: 'ai' });
    expect(duplicateVote.status).toBe(409);

    const adminData = await request(app).get('/api/companies/employee-hub/content').set('Authorization', `Bearer ${adminToken}`);
    const results = adminData.body.data.surveys.find((survey) => survey.id === surveyId);
    expect(results).toMatchObject({ resultsVisible: true, responseCount: 5 });
    expect(results.options[0]).toMatchObject({ id: 'ai', votes: 5 });
    expect(results).not.toHaveProperty('voterHashes');
  });
});
