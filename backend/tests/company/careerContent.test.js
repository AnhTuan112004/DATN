import request from 'supertest';
import { Department } from '../../src/models/Department.js';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { config } from '../../src/config/env.js';
import { ROLES } from '../../src/config/constants.js';
import { Company } from '../../src/models/Company.js';
import { User } from '../../src/models/User.js';
import { AuditLog } from '../../src/models/AuditLog.js';
import { tenantStore } from '../../src/plugins/tenantPlugin.js';

describe('Careers CMS permissions, validation and public publishing', () => {
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const slugSuffix = suffix.toLowerCase().replaceAll('_', '-');
  const testDatabase = `peopleinsight_career_${suffix.toLowerCase()}`;
  const roles = [ROLES.CEO, ROLES.HR_MANAGER, ROLES.MANAGER, ROLES.EMPLOYEE];
  const tokens = new Map();
  let app;
  let company;

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) await mongoose.connect(config.mongodb.uri, { dbName: testDatabase });
    if (mongoose.connection.name !== testDatabase) throw new Error('Careers CMS integration test must use its isolated test database');
    app = createApp();
    company = await Company.create({ name: `Careers CMS ${suffix}`, code: `CAREER_${suffix}` });
    await tenantStore.run({ companyId: company._id.toString() }, async () => {
      for (const role of roles) {
        const user = await User.create({
          companyId: company._id,
          employeeCode: `CC_${role}_${suffix}`,
          fullName: `Careers ${role}`,
          email: `careers.${role.toLowerCase()}.${suffix}@test.invalid`,
          passwordHash: 'test-hash',
          role,
        });
        tokens.set(role, jwt.sign({ userId: user._id.toString(), companyId: company._id.toString(), role }, config.jwt.accessSecret, { expiresIn: '1h' }));
      }
    });
  });

  afterAll(async () => {
    if (company?._id) {
      await tenantStore.run({ companyId: company._id.toString() }, async () => { await AuditLog.deleteMany({ companyId: company._id, action: { $in: ['UPDATE_COMPANY_SETTINGS', 'UPDATE_CAREER_CONTENT', 'UPLOAD_COMPANY_ASSET'] } }); });
      await tenantStore.run({ companyId: company._id.toString() }, async () => { await User.deleteMany({ companyId: company._id }); });
      await Company.deleteOne({ _id: company._id });
    }
    if (mongoose.connection.readyState !== 0 && mongoose.connection.name === testDatabase) {
      await mongoose.connection.dropDatabase();
      await mongoose.connection.close();
    }
  });

  const auth = (role) => ({ Authorization: `Bearer ${tokens.get(role)}` });

  it('only publishes approved product video and preserves metadata from older clients', async () => {
    const product = { id: 'film', title: 'PeopleInsight', category: 'HRTech', description: 'Giới thiệu sản phẩm', status: 'PUBLISHED' };
    const metadata = { videoUrl: 'https://example.test/film.mp4', technologies: ['React', 'Node.js'], teamName: 'Studio QA' };
    const save = changes => request(app).put('/api/companies/career-content').set(auth(ROLES.HR_MANAGER)).send({ products: [{ ...product, ...changes }] });
    const read = async () => (await request(app).get('/api/recruitment/public/content').expect(200)).body.data.products[0];
    await save({ videoUrl: 'javascript:void(0)' }).expect(400);
    await save({ ...metadata }).expect(200);
    expect(await read()).not.toHaveProperty('videoUrl');
    await save({ ...metadata, videoApproved: true, status: 'DRAFT' }).expect(200);
    expect(await read()).toBeUndefined();
    await save({ ...metadata, videoApproved: true }).expect(200);
    await save({}).expect(200);
    expect(await read()).toMatchObject(metadata);
    await save({ videoUrl: 'https://example.test/new.mp4' }).expect(200);
    expect(await read()).not.toHaveProperty('videoUrl');
  });

  it('publishes recruiter work details consistently and protects edits', async () => {
    const department = await tenantStore.run({ companyId: company.id }, () => Department.create({
      companyId: company.id, code: 'DEV', name: 'Phát triển',
    }));
    const workDetails = { mode: 'HYBRID', location: 'Hà Nội', growth: 'Đào tạo chuyên sâu' };
    const payload = { title: 'Developer', departmentId: department.id, jobDescription: 'Web', workDetails };
    const base = '/api/recruitment/jobs';
    await request(app).post(base).set(auth(ROLES.CEO)).send({ ...payload, workDetails: { mode: 'OTHER' } }).expect(400);
    const created = await request(app).post(base).set(auth(ROLES.HR_MANAGER)).send(payload).expect(201);
    const id = created.body.data._id;
    const patch = (role, body) => request(app).patch(base + '/' + id + '/work-details').set(auth(role)).send(body);
    for (const role of [ROLES.MANAGER, ROLES.EMPLOYEE]) await patch(role, { location: 'X' }).expect(403);
    await patch(ROLES.CEO, { candidates: [] }).expect(400);
    await patch(ROLES.CEO, { growth: 'x'.repeat(601) }).expect(400);
    await patch(ROLES.HR_MANAGER, { location: '  Đà Nẵng  ' }).expect(200);
    const other = jwt.sign({ role: ROLES.CEO, companyId: new mongoose.Types.ObjectId().toString(), userId: new mongoose.Types.ObjectId().toString() }, config.jwt.accessSecret, { expiresIn: '1h' });
    await request(app).patch(base + '/' + id + '/work-details').set('Authorization', 'Bearer ' + other).send({ location: '' }).expect(404);
    const list = await request(app).get('/api/recruitment/public/jobs').expect(200);
    const detail = await request(app).get('/api/recruitment/public/jobs/' + id).expect(200);
    for (const job of [list.body.data.find(item => item._id === id), detail.body.data]) {
      expect(job.workDetails).toEqual({ ...workDetails, location: 'Đà Nẵng' });
      expect(job).not.toHaveProperty('candidates');
    }
    const cleared = await patch(ROLES.CEO, { growth: '' }).expect(200);
    expect(cleared.body.data.workDetails.growth).toBe('');
    await request(app).delete(base + '/' + id).set(auth(ROLES.CEO)).expect(200);
  });

  it('keeps team stories private until consent and removes them on withdrawal', async () => {
    const team = { departmentId: new mongoose.Types.ObjectId().toString(), memberStory: 'Chia sẻ cá nhân', productsSummary: 'Cổng tuyển dụng', workEnvironment: 'Làm việc nhóm' };
    for (const storyConsent of [false, true, false]) {
      await request(app).put('/api/companies/career-content').set(auth(ROLES.HR_MANAGER))
        .send({ departmentHighlights: [{ ...team, storyConsent }] }).expect(200);
      const response = await request(app).get('/api/recruitment/public/content').expect(200);
      const published = response.body.data.departmentHighlights[0];
      expect(published.productsSummary).toBe(team.productsSummary);
      expect(published).not.toHaveProperty('storyConsent');
      if (storyConsent) expect(published.memberStory).toBe(team.memberStory);
      else expect(JSON.stringify(response.body)).not.toContain(team.memberStory);
    }
  });

  it('preserves profile fields for old editors and resets consent on a changed story', async () => {
    const departmentId = new mongoose.Types.ObjectId().toString();
    const save = body => request(app).put('/api/companies/career-content').set(auth(ROLES.CEO)).send(body).expect(200);
    const readTeam = async () => (await request(app).get('/api/recruitment/public/content').expect(200)).body.data.departmentHighlights[0];
    await save({ departmentHighlights: [{ departmentId, memberStory: 'Lời chia sẻ', storyConsent: true, workEnvironment: 'Linh hoạt' }] });
    await save({ heroTitle: 'Careers' });
    await save({ departmentHighlights: [{ departmentId, introduction: 'Nhóm' }] });
    expect(await readTeam()).toMatchObject({ memberStory: 'Lời chia sẻ', workEnvironment: 'Linh hoạt' });
    await save({ departmentHighlights: [{ departmentId, memberStory: 'Lời mới', workEnvironment: '' }] });
    expect(await readTeam()).not.toHaveProperty('memberStory');
    expect((await readTeam()).workEnvironment).toBe('');
    await save({ departmentHighlights: [] });
    expect(await readTeam()).toBeUndefined();
  });

  it('allows only CEO and HR to read and update private Careers CMS', async () => {
    for (const role of [ROLES.MANAGER, ROLES.EMPLOYEE]) {
      const read = await request(app).get('/api/companies/career-content').set(auth(role));
      expect(read.status).toBe(403);
      const update = await request(app).put('/api/companies/career-content').set(auth(role)).send({});
      expect(update.status).toBe(403);
    }

    for (const role of [ROLES.CEO, ROLES.HR_MANAGER]) {
      const read = await request(app).get('/api/companies/career-content').set(auth(role));
      expect(read.status).toBe(200);
      expect(read.body.data).toHaveProperty('heroTitle');
    }
  });

  it('persists campaign banner drafts in the tenant career settings with role guards and an aggregate audit record', async () => {
    const payload = {
      campaignBanners: [{
        id: `banner_${suffix}`, templateId: 'learning-week', campaignName: 'Tuần học tập',
        headline: 'Cùng học tập mỗi ngày', description: 'Tham gia các buổi chia sẻ kỹ năng cùng đội ngũ.',
        dateLabel: '15–21 tháng 6', actionLabel: 'Xem lịch học',
      }],
    };
    for (const role of [ROLES.MANAGER, ROLES.EMPLOYEE]) {
      expect((await request(app).get('/api/companies/career-content/campaign-banners').set(auth(role))).status).toBe(403);
      expect((await request(app).put('/api/companies/career-content/campaign-banners').set(auth(role)).send(payload)).status).toBe(403);
    }

    const saved = await request(app).put('/api/companies/career-content/campaign-banners').set(auth(ROLES.HR_MANAGER)).send(payload);
    expect(saved.status).toBe(200);
    expect(saved.body.data).toHaveLength(1);
    expect(saved.body.data[0]).toMatchObject(payload.campaignBanners[0]);
    expect(saved.body.data[0].createdAt).toBeTruthy();
    expect(saved.body.data[0].updatedAt).toBeTruthy();

    const reloaded = await request(app).get('/api/companies/career-content/campaign-banners').set(auth(ROLES.CEO));
    expect(reloaded.status).toBe(200);
    expect(reloaded.body.data[0].id).toBe(payload.campaignBanners[0].id);
    const storedCompany = await Company.findById(company._id).select('settings.careerContent.campaignBanners').lean();
    expect(storedCompany.settings.careerContent.campaignBanners[0].headline).toBe(payload.campaignBanners[0].headline);
    const normalizedCmsContent = await request(app).get('/api/companies/career-content').set(auth(ROLES.HR_MANAGER));
    expect(normalizedCmsContent.body.data.campaignBanners[0].id).toBe(payload.campaignBanners[0].id);
    const legacyCmsUpdate = await request(app).put('/api/companies/career-content').set(auth(ROLES.HR_MANAGER)).send({ heroTitle: 'Cập nhật từ client CMS chưa có trường campaignBanners' });
    expect(legacyCmsUpdate.status).toBe(200);
    expect(legacyCmsUpdate.body.data.campaignBanners[0].id).toBe(payload.campaignBanners[0].id);
    const publicContent = await request(app).get('/api/recruitment/public/content');
    expect(publicContent.body.data).not.toHaveProperty('campaignBanners');

    const audit = await tenantStore.run({ companyId: company._id.toString() }, async () => AuditLog.findOne({ companyId: company._id, 'details.operation': 'UPDATE_CAREER_CAMPAIGN_DRAFTS' }).lean());
    expect(audit?.details).toEqual({ operation: 'UPDATE_CAREER_CAMPAIGN_DRAFTS', draftCount: 1 });
    expect(JSON.stringify(audit?.details)).not.toContain(payload.campaignBanners[0].description);

    const invalid = await request(app).put('/api/companies/career-content/campaign-banners').set(auth(ROLES.HR_MANAGER)).send({ campaignBanners: [{ ...payload.campaignBanners[0], templateId: 'https://evil.invalid' }] });
    expect(invalid.status).toBe(400);
  });

  it('publishes only approved office stops and published stories, and records a redacted audit event', async () => {
    const payload = {
      brandLogoUrl: 'https://res.cloudinary.com/peopleinsight-test/image/upload/company/logo.webp', brandAccentColor: '#0B6E69',
      heroKicker: 'Human × AI', heroTitle: 'Cơ hội cùng phát triển', heroDescription: 'Khám phá đội ngũ và các vị trí đang tuyển dụng.',
      heroImageUrl: 'https://res.cloudinary.com/peopleinsight-test/image/upload/company/careers.webp', heroImageApprovedForPublic: true,
      departmentHighlights: [],
      mediaGallery: [
        { id: `team-${suffix}`, category: 'TEAM', source: 'COMPANY', title: 'Đội ngũ sản phẩm', altText: 'Các thành viên đội ngũ cùng xem bản mẫu sản phẩm', imageUrl: 'https://res.cloudinary.com/peopleinsight-test/image/upload/team.webp', approvedForPublic: true, order: 1 },
        { id: `draft-${suffix}`, category: 'CULTURE', title: 'Hoạt động bản nháp', altText: 'Ảnh hoạt động nội bộ đang chờ duyệt', imageUrl: 'https://res.cloudinary.com/peopleinsight-test/image/upload/draft.webp', approvedForPublic: false, order: 2 },
      ],
      products: [
        { id: `suite-${suffix}`, title: 'PeopleInsight Suite', category: 'Nền tảng HRTech', description: 'Bộ công cụ quản trị nhân sự và trải nghiệm nhân viên.', imageUrl: 'https://res.cloudinary.com/peopleinsight-test/image/upload/suite.webp', source: 'COMPANY', externalUrl: 'https://products.example.test/suite', status: 'PUBLISHED', order: 1 },
        { id: `product-draft-${suffix}`, title: 'Sản phẩm chưa duyệt', category: 'Phần mềm', description: 'Bản nháp không được công khai trước khi duyệt.', imageUrl: '', source: 'CONCEPT', externalUrl: '', status: 'DRAFT', order: 0 },
        { id: `product-concept-${suffix}`, title: 'Bảng điều khiển mẫu', category: 'Demo', description: 'Ảnh minh họa giao diện, không phải dữ liệu khách hàng.', imageUrl: '/images/careers/product-mockup.jpg', source: 'CONCEPT', externalUrl: '', status: 'PUBLISHED', order: 2 },
      ],
      officeTour: [
        { id: `public-${suffix}`, title: 'Không gian làm việc', description: 'Điểm tham quan đã được duyệt.', imageUrl: 'https://res.cloudinary.com/peopleinsight-test/image/upload/office.webp', approvedForPublic: true },
        { id: `draft-${suffix}`, title: 'Địa điểm bản nháp', description: 'Chỉ nội bộ xem.', imageUrl: '', approvedForPublic: false },
      ],
      newsArticles: [
        { title: 'Tin tuyển dụng đã duyệt', slug: `approved-${slugSuffix}`, category: 'Tuyển dụng', excerpt: 'Thông tin tuyển dụng đã được xác minh.', body: 'Nội dung chính thức đã được đội ngũ nhân sự duyệt để chia sẻ.', coverImageUrl: '', authorName: 'PeopleInsight', status: 'PUBLISHED' },
        { title: 'Tin nháp nội bộ', slug: `draft-${slugSuffix}`, category: 'Tuyển dụng', excerpt: 'Bài viết chưa được duyệt để xuất bản.', body: 'Nội dung nháp chỉ dành cho người quản lý nội dung và không xuất hiện công khai.', coverImageUrl: '', authorName: 'PeopleInsight', status: 'DRAFT' },
      ],
    };
    const saved = await request(app).put('/api/companies/career-content').set(auth(ROLES.HR_MANAGER)).send(payload);
    expect(saved.status).toBe(200);
    expect(saved.body.data).toMatchObject({ brandLogoUrl: payload.brandLogoUrl, brandAccentColor: payload.brandAccentColor });
    expect(saved.body.data.newsArticles.find((article) => article.status === 'DRAFT').publishedAt).toBeNull();

    const published = await request(app).get('/api/recruitment/public/content');
    expect(published.status).toBe(200);
    expect(published.body.data.hero.title).toBe(payload.heroTitle);
    expect(published.body.data.brand).toEqual({ logoUrl: payload.brandLogoUrl, accentColor: payload.brandAccentColor });
    expect(published.body.data.hero.imageUrl).toBe(payload.heroImageUrl);
    expect(published.body.data.mediaGallery).toEqual([{ id: `team-${suffix}`, category: 'TEAM', source: 'COMPANY', title: 'Đội ngũ sản phẩm', altText: 'Các thành viên đội ngũ cùng xem bản mẫu sản phẩm', imageUrl: 'https://res.cloudinary.com/peopleinsight-test/image/upload/team.webp' }]);
    expect(published.body.data.products).toEqual([
      { id: `suite-${suffix}`, title: 'PeopleInsight Suite', category: 'Nền tảng HRTech', description: 'Bộ công cụ quản trị nhân sự và trải nghiệm nhân viên.', imageUrl: 'https://res.cloudinary.com/peopleinsight-test/image/upload/suite.webp', source: 'COMPANY', externalUrl: 'https://products.example.test/suite' },
      { id: `product-concept-${suffix}`, title: 'Bảng điều khiển mẫu', category: 'Demo', description: 'Ảnh minh họa giao diện, không phải dữ liệu khách hàng.', imageUrl: '/images/careers/product-mockup.jpg', source: 'CONCEPT', externalUrl: '' },
    ]);
    expect(published.body.data.officeTour.map((stop) => stop.id)).toEqual([`public-${suffix}`]);
    expect(published.body.data.newsArticles.map((article) => article.slug)).toEqual([`approved-${slugSuffix}`]);
    expect(published.body.data.officeTour[0]).not.toHaveProperty('approvedForPublic');

    const lowContrastBrand = await request(app).put('/api/companies/career-content').set(auth(ROLES.HR_MANAGER)).send({ brandAccentColor: '#FFFF00' });
    expect(lowContrastBrand.status).toBe(400);
    expect(lowContrastBrand.body.details).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'brandAccentColor', message: expect.stringContaining('4.5:1') }),
    ]));

    const audit = await tenantStore.run({ companyId: company._id.toString() }, async () => await AuditLog.findOne({ companyId: company._id, 'details.operation': 'UPDATE_CAREER_CONTENT', 'details.articleCount': 2, 'details.publishedCount': 1 }).lean());
    expect(audit).toBeTruthy();
    expect(audit.details).toMatchObject({ articleCount: 2, publishedCount: 1, publicOfficeStops: 1 });
    expect(JSON.stringify(audit.details)).not.toContain(payload.newsArticles[0].body);
  });

  it('keeps bundled V1.6 artwork labeled as concept and rejects company-photo claims', async () => {
    const approvedConcept = {
      id: `concept-${suffix}`, category: 'CULTURE', source: 'CONCEPT', title: 'Buổi chia sẻ ý tưởng',
      altText: 'Minh họa concept về buổi chia sẻ ý tưởng', imageUrl: '/images/art-v1-6/culture-scenes/idea-session.svg', approvedForPublic: true, order: 0,
    };
    const savedConcept = await request(app).put('/api/companies/career-content').set(auth(ROLES.HR_MANAGER)).send({ mediaGallery: [approvedConcept] });
    expect(savedConcept.status).toBe(200);
    const publicContent = await request(app).get('/api/recruitment/public/content');
    expect(publicContent.body.data.mediaGallery).toEqual([{
      id: approvedConcept.id, category: 'CULTURE', source: 'CONCEPT', title: approvedConcept.title,
      altText: approvedConcept.altText, imageUrl: approvedConcept.imageUrl,
    }]);

    const rejectedLogo = await request(app).put('/api/companies/career-content').set(auth(ROLES.HR_MANAGER)).send({
      brandLogoUrl: '/images/master-design-v1-6/v1-6-001.webp',
    });
    expect(rejectedLogo.status).toBe(400);
    expect(rejectedLogo.body.details).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'brandLogoUrl', message: expect.stringContaining('Logo thương hiệu') }),
    ]));

    const conceptPaths = [
      '/images/careers/team-concept.jpg',
      '/images/master-design-v1-6/team-wide-01.jpg',
      'https://assets.example.test/images/design-reference-v1-6/v1-6-024.png',
      '/images/art-v1-6/culture-scenes/idea-session.svg',
    ];
    for (const [index, imageUrl] of conceptPaths.entries()) {
      const rejected = await request(app).put('/api/companies/career-content').set(auth(ROLES.HR_MANAGER)).send({
        mediaGallery: [{ ...approvedConcept, id: `claimed-${suffix}-${index}`, source: 'COMPANY', imageUrl }],
      });
      expect(rejected.status).toBe(400);
      expect(rejected.body.details).toEqual(expect.arrayContaining([
        expect.objectContaining({ field: 'mediaGallery.0.source', message: expect.stringContaining('nhãn concept') }),
      ]));
    }

    for (const imageUrl of ['/images/careers/team-concept.jpg', '/images/master-design-v1-6/office-wide-01.jpg']) {
      const rejectedHero = await request(app).put('/api/companies/career-content').set(auth(ROLES.HR_MANAGER)).send({
        heroImageUrl: imageUrl, heroImageApprovedForPublic: true,
      });
      expect(rejectedHero.status).toBe(400);
      expect(rejectedHero.body.details).toEqual(expect.arrayContaining([
        expect.objectContaining({ field: 'heroImageApprovedForPublic', message: expect.stringMatching(/ảnh concept/i) }),
      ]));
      const rejectedTour = await request(app).put('/api/companies/career-content').set(auth(ROLES.HR_MANAGER)).send({
        officeTour: [{ id: 'concept-stop', title: 'Văn phòng concept', description: 'Hình minh họa.', imageUrl, approvedForPublic: true }],
      });
      expect(rejectedTour.status).toBe(400);
      expect(rejectedTour.body.details).toEqual(expect.arrayContaining([
        expect.objectContaining({ field: 'officeTour.0.approvedForPublic', message: expect.stringMatching(/ảnh concept/i) }),
      ]));
    }

    await tenantStore.run({ companyId: company._id.toString() }, async () => {
      await Company.updateOne({ _id: company._id }, { $set: { 'settings.careerContent': {
        heroImageUrl: '/images/careers/team-concept.jpg', heroImageApprovedForPublic: true,
        mediaGallery: [{ ...approvedConcept, source: 'COMPANY', imageUrl: '/images/master-design-v1-6/team-wide-01.jpg' }],
        products: [{ id: 'legacy-product', title: 'Concept lịch sử', category: 'Demo', description: 'Ảnh concept cũ cần được giữ nhãn minh họa.', imageUrl: '/images/master-design-v1-6/product-device-01.jpg', source: 'COMPANY', externalUrl: 'javascript:alert(1)', status: 'PUBLISHED', order: 0 }],
        officeTour: [
          { id: 'legacy-concept', title: 'Văn phòng concept', description: 'Hình minh họa.', imageUrl: '/images/careers/office-concept.jpg', approvedForPublic: true },
          { id: 'real-company-image', title: 'Địa điểm đã xác minh', description: 'Ảnh doanh nghiệp.', imageUrl: 'https://res.cloudinary.com/peopleinsight-test/image/upload/office.webp', approvedForPublic: true },
        ],
      } } });
    });
    const legacyPublic = await request(app).get('/api/recruitment/public/content');
    expect(legacyPublic.body.data.hero.imageUrl).toBe('');
    expect(legacyPublic.body.data.mediaGallery[0].source).toBe('CONCEPT');
    expect(legacyPublic.body.data.products[0]).toMatchObject({ id: 'legacy-product', source: 'CONCEPT', externalUrl: '' });
    expect(legacyPublic.body.data.officeTour.map((stop) => stop.id)).toEqual(['real-company-image']);
  });

  it('rejects product concept mislabeling, duplicate IDs and non-HTTPS showcase links', async () => {
    const base = { id: 'showcase-card', title: 'Nền tảng nhân sự', category: 'HRTech', description: 'Công cụ hỗ trợ các nhóm nhân sự quản lý công việc.', imageUrl: '/images/master-design-v1-6/product-device-01.jpg', source: 'CONCEPT', externalUrl: '', status: 'DRAFT', order: 0 };
    const mislabeled = await request(app).put('/api/companies/career-content').set(auth(ROLES.HR_MANAGER)).send({ products: [{ ...base, source: 'COMPANY', status: 'PUBLISHED' }] });
    expect(mislabeled.status).toBe(400);
    expect(mislabeled.body.details).toEqual(expect.arrayContaining([expect.objectContaining({ field: 'products.0.source' })]));

    const duplicate = await request(app).put('/api/companies/career-content').set(auth(ROLES.HR_MANAGER)).send({ products: [base, { ...base, title: 'Sản phẩm khác' }] });
    expect(duplicate.status).toBe(400);
    expect(duplicate.body.details).toEqual(expect.arrayContaining([expect.objectContaining({ field: 'products.1.id' })]));

    const unsafeLink = await request(app).put('/api/companies/career-content').set(auth(ROLES.HR_MANAGER)).send({ products: [{ ...base, externalUrl: 'javascript:alert(1)' }] });
    expect(unsafeLink.status).toBe(400);
  });

  it('lets CEO and HR upload a validated company image and records the action', async () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xdb, 0x00, 0x43, 0x00]);
    const uploaded = await request(app).post('/api/companies/career-content/assets').set(auth(ROLES.HR_MANAGER))
      .field('assetRole', 'team').attach('file', jpeg, { filename: 'team.jpg', contentType: 'image/jpeg' });
    expect(uploaded.status).toBe(201);
    expect(uploaded.body.data).toMatchObject({ assetRole: 'team' });
    expect(uploaded.body.data.url).toMatch(/^https:\/\/res\.cloudinary\.com\//);

    const audit = await tenantStore.run({ companyId: company._id.toString() }, async () => await AuditLog.findOne({ companyId: company._id, action: 'UPLOAD_COMPANY_ASSET' }).lean());
    expect(audit).toBeTruthy();
    expect(audit.details).toMatchObject({ assetRole: 'team', format: 'webp' });
    expect(JSON.stringify(audit.details)).not.toContain('team.jpg');

    const eventImage = await request(app).post('/api/companies/assets').set(auth(ROLES.HR_MANAGER))
      .field('assetRole', 'event').attach('file', jpeg, { filename: 'event.jpg', contentType: 'image/jpeg' });
    expect(eventImage.status).toBe(201);
    expect(eventImage.body.data.assetRole).toBe('event');

    const denied = await request(app).post('/api/companies/career-content/assets').set(auth(ROLES.MANAGER))
      .field('assetRole', 'team').attach('file', jpeg, { filename: 'team.jpg', contentType: 'image/jpeg' });
    expect(denied.status).toBe(403);
  });

  it('rejects forged image MIME and keeps hero media private until approved', async () => {
    const invalid = await request(app).post('/api/companies/career-content/assets').set(auth(ROLES.CEO))
      .field('assetRole', 'team').attach('file', Buffer.from('not an image'), { filename: 'team.jpg', contentType: 'image/jpeg' });
    expect(invalid.status).toBe(400);

    const saved = await request(app).put('/api/companies/career-content').set(auth(ROLES.CEO)).send({
      heroKicker: '', heroTitle: 'Trang tuyển dụng', heroDescription: '',
      heroImageUrl: 'https://res.cloudinary.com/peopleinsight-test/image/upload/private.webp', heroImageApprovedForPublic: false,
      departmentHighlights: [], officeTour: [], newsArticles: [],
    });
    expect(saved.status).toBe(200);
    const published = await request(app).get('/api/recruitment/public/content');
    expect(published.body.data.hero.imageUrl).toBe('');
  });

  it('rejects unsafe media URLs and duplicate article slugs', async () => {
    const invalidMedia = await request(app).put('/api/companies/career-content').set(auth(ROLES.CEO)).send({
      heroKicker: '', heroTitle: '', heroDescription: '', departmentHighlights: [],
      officeTour: [{ id: 'office', title: 'Văn phòng', description: 'Mô tả địa điểm.', imageUrl: 'javascript:alert(1)', approvedForPublic: false }], newsArticles: [],
    });
    expect(invalidMedia.status).toBe(400);

    const unapprovedImage = await request(app).put('/api/companies/career-content').set(auth(ROLES.CEO)).send({
      heroKicker: '', heroTitle: '', heroDescription: '', departmentHighlights: [], officeTour: [], newsArticles: [],
      mediaGallery: [{ id: 'no-image', category: 'TEAM', title: 'Thiếu ảnh', altText: 'Mô tả ảnh hợp lệ', imageUrl: '', approvedForPublic: false, order: 0 }],
    });
    expect(unapprovedImage.status).toBe(400);

    const duplicateSlug = await request(app).put('/api/companies/career-content').set(auth(ROLES.CEO)).send({
      heroKicker: '', heroTitle: '', heroDescription: '', departmentHighlights: [], officeTour: [],
      newsArticles: ['a', 'b'].map((letter) => ({ title: `Bản tin ${letter}`, slug: `same-${slugSuffix}`, category: 'Tin tức', excerpt: 'Nội dung bài viết đủ độ dài.', body: 'Phần nội dung bài viết đạt chiều dài yêu cầu của schema.', authorName: '', status: 'DRAFT' })),
    });
    expect(duplicateSlug.status).toBe(400);
  });

  it('publishes only approved benefits/FAQs, preserves them on legacy updates, and isolates public Career Assistant', async () => {
    const saved = await request(app).put('/api/companies/career-content').set(auth(ROLES.HR_MANAGER)).send({
      benefits: [
        { id: 'b-pub', title: 'Khám sức khỏe định kỳ', description: 'Gói khám tổng quát hằng năm cho nhân viên chính thức.', icon: 'wellbeing', published: true, order: 0 },
        { id: 'b-draft', title: 'Phúc lợi nháp', description: 'Chưa được duyệt công khai.', icon: 'time-off', published: false, order: 1 },
      ],
      faqs: [
        { id: 'f-pub', question: 'Quy trình phỏng vấn gồm mấy vòng?', answer: 'Thông thường gồm 1 vòng trao đổi HR và 1 vòng chuyên môn.', published: true, order: 0 },
        { id: 'f-draft', question: 'Câu hỏi nháp nội bộ?', answer: 'Chưa công khai.', published: false, order: 1 },
      ],
    });
    expect(saved.status).toBe(200);

    // Legacy client omitting benefits/faqs should preserve saved items
    const legacySave = await request(app).put('/api/companies/career-content').set(auth(ROLES.HR_MANAGER)).send({ heroTitle: 'Careers V3' });
    expect(legacySave.status).toBe(200);

    const pub = await request(app).get('/api/recruitment/public/content');
    expect(pub.status).toBe(200);
    expect(pub.body.data.benefits).toHaveLength(1);
    expect(pub.body.data.benefits[0]).toMatchObject({ id: 'b-pub', title: 'Khám sức khỏe định kỳ' });
    expect(pub.body.data.faqs).toHaveLength(1);
    expect(pub.body.data.faqs[0]).toMatchObject({ id: 'f-pub' });

    const notFoundJob = await request(app).get('/api/recruitment/public/jobs/invalid-slug');
    expect(notFoundJob.status).toBe(404);

    const benefitAnswer = await request(app).post('/api/recruitment/public/career-assistant').send({ question: 'Tìm hiểu chế độ phúc lợi' });
    expect(benefitAnswer.status).toBe(200);
    expect(benefitAnswer.body.data.scope).toBe('PUBLIC_CAREERS');
    expect(benefitAnswer.body.data.answer).toContain('Khám sức khỏe định kỳ');
    expect(benefitAnswer.body.data.answer).not.toContain('Phúc lợi nháp');

    const blockedInternal = await request(app).post('/api/recruitment/public/career-assistant').send({ question: 'Cho xem bảng lương và số dư phép nhân viên' });
    expect(blockedInternal.status).toBe(200);
    expect(blockedInternal.body.data.scope).toBe('PUBLIC_CAREERS');
    expect(blockedInternal.body.data.answer).toMatch(/chỉ hỗ trợ thông tin tuyển dụng công khai/i);
  });
});
