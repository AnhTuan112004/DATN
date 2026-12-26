/**
 * [Quản trị Doanh nghiệp] Nghiệp vụ cập nhật cấu hình công ty 2026, địa điểm GPS, nội dung Cổng nhân viên, tiến độ học tập và khảo sát.
 * @author nat
 */
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { Company } from '../models/Company.js';
import { User } from '../models/User.js';
import { AuditLog } from '../models/AuditLog.js';
import { AUDIT_ACTIONS } from '../config/constants.js';

/**
 * Lấy thông tin hồ sơ doanh nghiệp & địa điểm GPS
 */
export const getCompanyProfile = async (companyId) => {
  const company = await Company.findById(companyId).select('name code settings.locations');
  if (!company) {
    const error = new Error('Doanh nghiệp không tồn tại');
    error.statusCode = 404;
    throw error;
  }
  return company;
};

/**
 * Cập nhật tên công ty và thông tin doanh nghiệp (Chỉ CEO)
 */
export const updateCompanyProfile = async (companyId, data, currentUser) => {
  const update = {};
  if (data.name) update.name = data.name.trim();
  if (data.code) update.code = data.code.trim().toUpperCase();

  const company = await Company.findByIdAndUpdate(
    companyId,
    { $set: update },
    { new: true }
  ).select('name code settings.locations');

  return company;
};

/**
 * Lấy danh sách địa điểm GPS Geofencing của công ty
 */
export const getLocations = async (companyId) => {
  const company = await Company.findById(companyId).select('name code settings.locations settings.activeLocationId');
  if (!company) {
    const error = new Error('Doanh nghiệp không tồn tại');
    error.statusCode = 404;
    throw error;
  }

  const rawLocations = company.settings?.locations || [];
  const activeId = company.settings?.activeLocationId;

  return rawLocations.map((loc, idx) => {
    const locObj = loc.toObject ? loc.toObject() : { ...loc };
    const isPrimary = activeId ? locObj.locationId === activeId : (Boolean(locObj.isPrimary) || idx === 0);
    return {
      ...locObj,
      isPrimary,
    };
  });
};

/**
 * Thêm mới một địa điểm GPS Geofencing (Cho phép nhiều địa điểm)
 */
export const addLocation = async (companyId, data, currentUser) => {
  const company = await Company.findById(companyId);
  if (!company) {
    const error = new Error('Doanh nghiệp không tồn tại');
    error.statusCode = 404;
    throw error;
  }

  const locationId = data.locationId || `loc_${Date.now().toString(36)}`;

  // Kiểm tra trùng lặp locationId
  const existingLoc = company.settings?.locations?.find((loc) => loc.locationId === locationId);
  if (existingLoc) {
    const error = new Error(`Mã địa điểm ${locationId} đã tồn tại trong công ty`);
    error.statusCode = 409;
    throw error;
  }

  const isFirstLocation = !company.settings?.locations || company.settings.locations.length === 0;
  const isPrimary = data.isPrimary !== undefined ? Boolean(data.isPrimary) : isFirstLocation;

  const newLocation = {
    locationId,
    name: data.name,
    latitude: data.latitude,
    longitude: data.longitude,
    radiusMeters: data.radiusMeters || 100,
    isPrimary,
  };

  if (isPrimary) {
    // Đặt làm primary -> reset các location khác
    await Company.updateOne(
      { _id: companyId },
      {
        $set: {
          'settings.locations.$[].isPrimary': false,
          'settings.activeLocationId': locationId,
        },
      }
    );
  }

  // Thêm vào danh sách locations (nhiều địa điểm)
  await Company.updateOne(
    { _id: companyId },
    { $push: { 'settings.locations': newLocation } }
  );

  // Ghi AuditLog kiểm toán
  await AuditLog.create({
    companyId,
    userId: currentUser.userId || currentUser.id,
    action: AUDIT_ACTIONS.UPDATE_COMPANY_SETTINGS,
    details: {
      operation: 'ADD_GPS_LOCATION',
      location: newLocation,
    },
  });

  return newLocation;
};

/**
 * Cập nhật một địa điểm GPS Geofencing
 */
export const updateLocation = async (companyId, locationId, data, currentUser) => {
  const company = await Company.findById(companyId);
  if (!company) {
    const error = new Error('Doanh nghiệp không tồn tại');
    error.statusCode = 404;
    throw error;
  }

  const existingLoc = company.settings?.locations?.find((loc) => loc.locationId === locationId);
  if (!existingLoc) {
    const error = new Error(`Không tìm thấy địa điểm ${locationId}`);
    error.statusCode = 404;
    throw error;
  }

  const updateFields = {};
  if (data.name !== undefined) updateFields['settings.locations.$[elem].name'] = data.name;
  if (data.latitude !== undefined) updateFields['settings.locations.$[elem].latitude'] = data.latitude;
  if (data.longitude !== undefined) updateFields['settings.locations.$[elem].longitude'] = data.longitude;
  if (data.radiusMeters !== undefined) updateFields['settings.locations.$[elem].radiusMeters'] = data.radiusMeters;

  await Company.updateOne(
    { _id: companyId },
    { $set: updateFields },
    { arrayFilters: [{ 'elem.locationId': locationId }] }
  );

  const updatedCompany = await Company.findById(companyId).select('settings.locations');
  const updatedLoc = updatedCompany.settings.locations.find((l) => l.locationId === locationId);

  // Ghi AuditLog
  await AuditLog.create({
    companyId,
    userId: currentUser.userId || currentUser.id,
    action: AUDIT_ACTIONS.UPDATE_COMPANY_SETTINGS,
    details: {
      operation: 'UPDATE_GPS_LOCATION',
      locationId,
      updatedData: data,
    },
  });

  return updatedLoc;
};

/**
 * Xóa một địa điểm GPS Geofencing
 */
export const deleteLocation = async (companyId, locationId, currentUser) => {
  const company = await Company.findById(companyId);
  if (!company) {
    const error = new Error('Doanh nghiệp không tồn tại');
    error.statusCode = 404;
    throw error;
  }

  const exists = company.settings?.locations?.some((loc) => loc.locationId === locationId);
  if (!exists) {
    const error = new Error(`Không tìm thấy địa điểm ${locationId}`);
    error.statusCode = 404;
    throw error;
  }

  await Company.updateOne(
    { _id: companyId },
    { $pull: { 'settings.locations': { locationId } } }
  );

  // Nếu xóa trúng địa điểm đang active, chuyển active sang địa điểm đầu tiên còn lại
  if (company.settings?.activeLocationId === locationId) {
    const remaining = (company.settings.locations || []).filter((l) => l.locationId !== locationId);
    const newActiveId = remaining.length > 0 ? remaining[0].locationId : null;
    await Company.updateOne(
      { _id: companyId },
      {
        $set: {
          'settings.activeLocationId': newActiveId,
        },
      }
    );
    if (newActiveId) {
      await Company.updateOne(
        { _id: companyId },
        { $set: { 'settings.locations.$[elem].isPrimary': true } },
        { arrayFilters: [{ 'elem.locationId': newActiveId }] }
      );
    }
  }

  // Ghi AuditLog
  await AuditLog.create({
    companyId,
    userId: currentUser.userId || currentUser.id,
    action: AUDIT_ACTIONS.UPDATE_COMPANY_SETTINGS,
    details: {
      operation: 'DELETE_GPS_LOCATION',
      locationId,
    },
  });

  return { success: true, message: `Đã xóa địa điểm ${locationId} thành công` };
};

/**
 * Chọn địa điểm hiện tại (Active Location) cho toàn công ty, GPS & Kiosk
 * Chỉ HR_MANAGER và CEO được phép thực hiện
 */
export const setActiveLocation = async (companyId, locationId, currentUser) => {
  const company = await Company.findById(companyId);
  if (!company) {
    const error = new Error('Doanh nghiệp không tồn tại');
    error.statusCode = 404;
    throw error;
  }

  const targetLoc = company.settings?.locations?.find((loc) => loc.locationId === locationId);
  if (!targetLoc) {
    const error = new Error(`Không tìm thấy địa điểm ${locationId}`);
    error.statusCode = 404;
    throw error;
  }

  // 1. Reset toàn bộ isPrimary: false, lưu activeLocationId
  await Company.updateOne(
    { _id: companyId },
    {
      $set: {
        'settings.locations.$[].isPrimary': false,
        'settings.activeLocationId': locationId,
      },
    }
  );

  // 2. Bật isPrimary: true cho location được chọn
  await Company.updateOne(
    { _id: companyId },
    {
      $set: {
        'settings.locations.$[elem].isPrimary': true,
      },
    },
    { arrayFilters: [{ 'elem.locationId': locationId }] }
  );

  // Ghi AuditLog
  await AuditLog.create({
    companyId,
    userId: currentUser.userId || currentUser.id,
    action: AUDIT_ACTIONS.UPDATE_COMPANY_SETTINGS,
    details: {
      operation: 'SET_ACTIVE_LOCATION',
      locationId,
      locationName: targetLoc.name,
    },
  });

  return {
    success: true,
    activeLocationId: locationId,
    location: {
      ...(targetLoc.toObject ? targetLoc.toObject() : targetLoc),
      isPrimary: true,
    },
  };
};

/**
 * Nạp / Đặt lại địa điểm «Phòng Bảo vệ ĐATN» phục vụ Hội đồng chấm thi
 */
export const seedDefenseLocation = async (companyId, currentUser) => {
  const company = await Company.findById(companyId);
  if (!company) {
    const error = new Error('Doanh nghiệp không tồn tại');
    error.statusCode = 404;
    throw error;
  }

  const defenseLocation = {
    locationId: 'loc_defense',
    name: 'Phòng Bảo vệ ĐATN - Hội đồng K23',
    latitude: 21.0362,
    longitude: 105.7829,
    radiusMeters: 100,
    isPrimary: true,
  };

  // Tách 2 bước updateOne để tránh lỗi MongoDB path conflict khi dùng $[] cùng lúc với $[elem] hoặc $push
  if (company.settings?.locations?.length > 0) {
    await Company.updateOne(
      { _id: companyId },
      { $set: { 'settings.locations.$[].isPrimary': false } }
    );
  }

  const existingLoc = company.settings?.locations?.find((loc) => loc.locationId === 'loc_defense');
  if (existingLoc) {
    await Company.updateOne(
      { _id: companyId },
      {
        $set: {
          'settings.activeLocationId': 'loc_defense',
          'settings.locations.$[elem].name': defenseLocation.name,
          'settings.locations.$[elem].latitude': defenseLocation.latitude,
          'settings.locations.$[elem].longitude': defenseLocation.longitude,
          'settings.locations.$[elem].radiusMeters': defenseLocation.radiusMeters,
          'settings.locations.$[elem].isPrimary': true,
        },
      },
      { arrayFilters: [{ 'elem.locationId': 'loc_defense' }] }
    );
  } else {
    await Company.updateOne(
      { _id: companyId },
      {
        $set: { 'settings.activeLocationId': 'loc_defense' },
        $push: { 'settings.locations': defenseLocation },
      }
    );
  }

  await AuditLog.create({
    companyId,
    userId: currentUser.userId || currentUser.id,
    action: AUDIT_ACTIONS.UPDATE_COMPANY_SETTINGS,
    details: {
      operation: 'SEED_DEFENSE_LOCATION',
      location: defenseLocation,
    },
  });

  return defenseLocation;
};

const publicDevice = ({ deviceId, description, isActive }) => ({ deviceId, description, isActive });

export async function manageKioskDevice(user, id, { description, operation = 'CREATE' }) {
  const { companyId, userId } = user;
  const deviceId = id || 'kiosk_' + randomUUID();
  const filter = { _id: companyId };
  let update;
  let token;
  if (operation === 'CREATE' || operation === 'ROTATE') {
    token = randomBytes(32).toString('base64url');
    const kioskSecretTokenHash = createHash('sha256').update(token).digest('hex');
    update = operation === 'CREATE'
      ? { $push: { 'settings.devices': { deviceId, description, kioskSecretTokenHash, isActive: true } } }
      : { $set: { 'settings.devices.$.kioskSecretTokenHash': kioskSecretTokenHash } };
  } else {
    update = { $set: { 'settings.devices.$.isActive': operation === 'UNLOCK' } };
  }
  if (operation !== 'CREATE') filter['settings.devices.deviceId'] = deviceId;
  const company = await Company.findOneAndUpdate(filter, update, { new: true, runValidators: true })
    .select('settings.devices.deviceId settings.devices.description settings.devices.isActive').lean();
  if (!company) throw Object.assign(new Error('Không tìm thấy công ty hoặc thiết bị Kiosk.'), { statusCode: 404 });
  await AuditLog.create({
    companyId, userId, action: AUDIT_ACTIONS.UPDATE_COMPANY_SETTINGS,
    details: { operation: 'KIOSK_' + operation, deviceId },
  });
  return { device: publicDevice(company.settings.devices.find(d => d.deviceId === deviceId)), token };
}

/**
 * Lấy toàn bộ tham số cấu hình hệ thống (Thuế, Bảo hiểm, OT, Ca làm việc)
 * Ẩn thông tin mật của thiết bị Kiosk (kioskSecretTokenHash)
 */
export const getCompanySettings = async (companyId) => {
  const company = await Company.findById(companyId)
    .select('name code settings')
    .lean();
  if (!company) {
    const error = new Error('Doanh nghiệp không tồn tại');
    error.statusCode = 404;
    throw error;
  }
  const { devices, ...safeSettings } = company.settings || {};
  return {
    name: company.name,
    code: company.code,
    settings: {
      ...safeSettings,
      devices: Array.isArray(devices)
        ? devices.map(publicDevice)
        : [],
    },
  };
};

/**
 * Cập nhật tham số cấu hình công ty (Thuế TNCN, Bảo hiểm, OT, Ca làm việc, Vùng lương)
 */
export const updateCompanySettings = async (companyId, payload, currentUser) => {
  const company = await Company.findById(companyId);
  if (!company) {
    const error = new Error('Doanh nghiệp không tồn tại');
    error.statusCode = 404;
    throw error;
  }

  const setObj = {};
  if (payload.region) setObj['settings.region'] = payload.region;
  if (typeof payload.nightShiftRate === 'number') setObj['settings.nightShiftRate'] = payload.nightShiftRate;
  if (typeof payload.otNightAdditionalRate === 'number') setObj['settings.otNightAdditionalRate'] = payload.otNightAdditionalRate;
  if (typeof payload.otMaxHoursPerYear === 'number') setObj['settings.otMaxHoursPerYear'] = payload.otMaxHoursPerYear;
  if (typeof payload.otDailyMaxHours === 'number') setObj['settings.otDailyMaxHours'] = payload.otDailyMaxHours;

  if (payload.otRates) {
    if (typeof payload.otRates.weekday === 'number') setObj['settings.otRates.weekday'] = payload.otRates.weekday;
    if (typeof payload.otRates.weekend === 'number') setObj['settings.otRates.weekend'] = payload.otRates.weekend;
    if (typeof payload.otRates.holiday === 'number') setObj['settings.otRates.holiday'] = payload.otRates.holiday;
  }

  // Cập nhật thông số thuế TNCN của mốc mới nhất đang có hiệu lực
  if (payload.activeTaxPolicy && Array.isArray(company.settings?.taxPolicies) && company.settings.taxPolicies.length > 0) {
    const idx = company.settings.taxPolicies.length - 1;
    const tp = payload.activeTaxPolicy;
    if (typeof tp.personalDeduction === 'number') setObj[`settings.taxPolicies.${idx}.personalDeduction`] = tp.personalDeduction;
    if (typeof tp.dependentDeduction === 'number') setObj[`settings.taxPolicies.${idx}.dependentDeduction`] = tp.dependentDeduction;
    if (typeof tp.mealAllowanceExemptCap === 'number') setObj[`settings.taxPolicies.${idx}.mealAllowanceExemptCap`] = tp.mealAllowanceExemptCap;
    if (typeof tp.otExemption === 'boolean') setObj[`settings.taxPolicies.${idx}.otExemption`] = tp.otExemption;
  }

  // Cập nhật tỷ lệ & trần bảo hiểm của mốc mới nhất đang có hiệu lực
  if (payload.activeInsuranceRate && Array.isArray(company.settings?.insuranceRates) && company.settings.insuranceRates.length > 0) {
    const idx = company.settings.insuranceRates.length - 1;
    const ir = payload.activeInsuranceRate;
    if (typeof ir.employeeRate === 'number') setObj[`settings.insuranceRates.${idx}.employeeRate`] = ir.employeeRate;
    if (typeof ir.employerRate === 'number') setObj[`settings.insuranceRates.${idx}.employerRate`] = ir.employerRate;
    if (typeof ir.capBhxhBhyt === 'number') setObj[`settings.insuranceRates.${idx}.capBhxhBhyt`] = ir.capBhxhBhyt;
  }

  // Cập nhật ca làm việc đầu tiên (Ca hành chính) nếu có
  if (payload.primaryShift && Array.isArray(company.settings?.shifts) && company.settings.shifts.length > 0) {
    const ps = payload.primaryShift;
    if (ps.startTime) setObj['settings.shifts.0.startTime'] = ps.startTime;
    if (ps.endTime) setObj['settings.shifts.0.endTime'] = ps.endTime;
    if (typeof ps.gracePeriodMinutes === 'number') setObj['settings.shifts.0.gracePeriodMinutes'] = ps.gracePeriodMinutes;
  }

  if (Object.keys(setObj).length > 0) {
    await Company.updateOne({ _id: companyId }, { $set: setObj });
  }

  await AuditLog.create({
    companyId,
    userId: currentUser.userId || currentUser.id,
    action: AUDIT_ACTIONS.UPDATE_COMPANY_SETTINGS,
    details: { operation: 'UPDATE_COMPANY_SETTINGS', updatedFields: Object.keys(setObj) },
  });

  return getCompanySettings(companyId);
};

// [nat] Lấy dữ liệu trang tuyển dụng content (getCareerContent)
export const getCareerContent = async (companyId) => {
  const company = await Company.findById(companyId)
    .select('settings.careerContent')
    .lean();
  if (!company) {
    const error = new Error('Doanh nghiệp không tồn tại');
    error.statusCode = 404;
    throw error;
  }
  return {
    ...(company.settings?.careerContent || {}),
    benefits: company.settings?.careerContent?.benefits || [],
    faqs: company.settings?.careerContent?.faqs || [],
    campaignBanners: company.settings?.careerContent?.campaignBanners || [],
  };
};

const surveyVoterHash = (surveyId, nonce) => createHash('sha256').update(`${surveyId}:${nonce}`).digest('hex');

// [nat] Lấy dữ liệu nhân viên cổng nhân viên (getEmployeeHub)
export const getEmployeeHub = async (companyId, voterNonce = '', userId = null) => {
  const company = await Company.findById(companyId)
    .select('name settings.holidays settings.careerContent.newsArticles settings.employeeHub')
    .lean();
  if (!company) return { companyName: '', newsArticles: [], holidays: [], events: [], onboardingGuides: [], learningPaths: [], celebrations: [], surveys: [] };
  const now = new Date();
  const today = new Date().toISOString().slice(0, 10);
  const year = today.slice(0, 4);
  const newsArticles = (company.settings?.careerContent?.newsArticles || [])
    .filter((article) => article.status === 'PUBLISHED')
    .sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0))
    .slice(0, 3)
    .map(({ _id, title, slug, category, excerpt, publishedAt }) => ({
      id: String(_id), title, slug, category, excerpt, publishedAt,
    }));
  const holidays = (company.settings?.holidays || [])
    .filter((holiday) => holiday.date >= today && holiday.date.startsWith(year))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5)
    .map(({ date, name }) => ({ date, name }));
  const events = (company.settings?.employeeHub?.events || [])
    .filter((event) => event.published && new Date(event.endsAt || event.startsAt) >= now)
    .sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt))
    .slice(0, 6)
    .map(({ id, title, description, imageUrl, startsAt, endsAt, location }) => ({ id, title, description, imageUrl: imageUrl || '', startsAt, endsAt, location }));
  const onboardingGuides = (company.settings?.employeeHub?.onboardingGuides || [])
    .filter((guide) => guide.published)
    .sort((a, b) => a.order - b.order)
    .slice(0, 8)
    .map(({ id, title, description, url, imageUrl }) => ({ id, title, description, url, imageUrl: imageUrl || '' }));
  const completedLearningItems = userId
    ? new Set((await User.findOne({ _id: userId, companyId }).select('_id +completedLearningItems').lean())?.completedLearningItems || [])
    : new Set();
  const learningPaths = (company.settings?.employeeHub?.learningPaths || [])
    .filter((path) => path.published)
    .sort((a, b) => a.order - b.order)
    .slice(0, 50)
    .map((path) => ({
      id: path.id, title: path.title, description: path.description, category: path.category,
      items: (path.items || []).slice().sort((a, b) => a.order - b.order).map((item) => ({
        id: item.id, title: item.title, description: item.description, url: item.url,
        durationMinutes: item.durationMinutes, completed: completedLearningItems.has(`${path.id}:${item.id}`),
      })),
    }));
  const surveys = (company.settings?.employeeHub?.surveys || [])
    .filter((survey) => survey.published && (!survey.closesAt || new Date(survey.closesAt) > now))
    .slice(0, 10)
    .map((survey) => {
      const responseCount = (survey.options || []).reduce((sum, option) => sum + (option.votes || 0), 0);
      const resultsVisible = responseCount >= 5;
      const voterHash = voterNonce ? surveyVoterHash(survey.id, voterNonce) : '';
      return {
        id: survey.id,
        question: survey.question,
        options: (survey.options || []).map(({ id, label, votes }) => ({ id, label, votes: resultsVisible ? votes : null })),
        resultsVisible,
        responseCount: resultsVisible ? responseCount : null,
        hasVoted: Boolean(voterHash && (survey.voterHashes || []).includes(voterHash)),
        closesAt: survey.closesAt || null,
      };
    });
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const celebrationUsers = await User.find({ isActive: true })
    .select('fullName hireDate +dateOfBirth +profilePrivacy')
    .lean();
  const celebrations = [];
  const addCelebration = (person, kind, month, day, label) => {
    if (!month || !day) return;
    let date = new Date(Date.UTC(now.getUTCFullYear(), month - 1, day));
    if (date.getUTCMonth() !== month - 1) date = new Date(Date.UTC(now.getUTCFullYear(), month, 0));
    if (date.getTime() < todayUtc) date = new Date(Date.UTC(date.getUTCFullYear() + 1, date.getUTCMonth(), date.getUTCDate()));
    const daysUntil = Math.floor((date.getTime() - todayUtc) / 86400000);
    if (daysUntil <= 30) celebrations.push({ name: person.fullName, kind, label, date: date.toISOString().slice(0, 10), daysUntil });
  };
  for (const person of celebrationUsers) {
    if (person.profilePrivacy?.showBirthdayInHub && person.dateOfBirth) {
      const birthDate = new Date(person.dateOfBirth);
      addCelebration(person, 'BIRTHDAY', birthDate.getUTCMonth() + 1, birthDate.getUTCDate(), 'Sinh nhật');
    }
    if (person.profilePrivacy?.showWorkAnniversaryInHub && person.hireDate) {
      const hireDate = new Date(person.hireDate);
      const anniversaryThisYear = new Date(Date.UTC(now.getUTCFullYear(), hireDate.getUTCMonth(), hireDate.getUTCDate()));
      const years = now.getUTCFullYear() - hireDate.getUTCFullYear() + Number(anniversaryThisYear.getTime() < todayUtc);
      if (years >= 1) addCelebration(person, 'WORK_ANNIVERSARY', hireDate.getUTCMonth() + 1, hireDate.getUTCDate(), `Kỷ niệm ${years} năm làm việc`);
    }
  }
  celebrations.sort((a, b) => a.daysUntil - b.daysUntil || a.name.localeCompare(b.name, 'vi'));
  return { companyName: company.name || '', newsArticles, holidays, events, onboardingGuides, learningPaths, celebrations: celebrations.slice(0, 8), surveys };
};

// [nat] Cập nhật nhân viên cổng nhân viên content (updateEmployeeHubContent)
export const updateEmployeeHubContent = async (companyId, content, currentUser) => {
  const company = await Company.findById(companyId).select('_id settings.employeeHub.surveys');
  if (!company) {
    const error = new Error('Doanh nghiệp không tồn tại'); error.statusCode = 404; throw error;
  }
  const update = {
    'settings.employeeHub.events': content.events,
    'settings.employeeHub.onboardingGuides': content.onboardingGuides,
    'settings.employeeHub.surveys': content.surveys.map((survey) => {
      const existing = company.settings?.employeeHub?.surveys?.find((item) => item.id === survey.id);
      return {
        ...survey,
        voterHashes: existing?.voterHashes || [],
        options: survey.options.map((option) => ({
          ...option,
          votes: existing?.options?.find((oldOption) => oldOption.id === option.id)?.votes || 0,
        })),
      };
    }),
  };
  if (Array.isArray(content.learningPaths)) update['settings.employeeHub.learningPaths'] = content.learningPaths;
  await Company.updateOne({ _id: companyId }, { $set: update }, { runValidators: true });
  await AuditLog.create({
    companyId,
    userId: currentUser.userId || currentUser.id,
    action: AUDIT_ACTIONS.UPDATE_COMPANY_SETTINGS,
    details: {
      operation: 'UPDATE_EMPLOYEE_HUB_CONTENT',
      eventCount: content.events.length,
      publishedEventCount: content.events.filter((event) => event.published).length,
      onboardingGuideCount: content.onboardingGuides.length,
      publishedGuideCount: content.onboardingGuides.filter((guide) => guide.published).length,
      learningPathCount: content.learningPaths?.length || 0,
      publishedLearningPathCount: (content.learningPaths || []).filter((path) => path.published).length,
      surveyCount: content.surveys.length,
      publishedSurveyCount: content.surveys.filter((survey) => survey.published).length,
    },
  });
  return getEmployeeHub(companyId);
};

// [nat] Lấy dữ liệu nhân viên cổng nhân viên content (getEmployeeHubContent)
export const getEmployeeHubContent = async (companyId) => {
  const company = await Company.findById(companyId).select('settings.employeeHub.events settings.employeeHub.onboardingGuides settings.employeeHub.learningPaths settings.employeeHub.anonymousFeedback settings.employeeHub.surveys').lean();
  if (!company) {
    const error = new Error('Doanh nghiệp không tồn tại'); error.statusCode = 404; throw error;
  }
  const hub = company.settings?.employeeHub || {};
  const surveys = (hub.surveys || []).map((survey) => {
    const responseCount = (survey.options || []).reduce((sum, option) => sum + (option.votes || 0), 0);
    const resultsVisible = responseCount >= 5;
    return {
      id: survey.id, question: survey.question, published: survey.published, closesAt: survey.closesAt || null,
      options: (survey.options || []).map(({ id, label, votes }) => ({ id, label, votes: resultsVisible ? votes : null })),
      resultsVisible, responseCount: resultsVisible ? responseCount : null,
    };
  });
  return {
    events: hub.events || [],
    onboardingGuides: hub.onboardingGuides || [],
    learningPaths: hub.learningPaths || [],
    anonymousFeedback: (hub.anonymousFeedback || []).slice().sort((a, b) => b.receivedOn.localeCompare(a.receivedOn)),
    surveys,
  };
};

// [nat] Cập nhật nhân viên đào tạo tiến độ (updateEmployeeLearningProgress)
export const updateEmployeeLearningProgress = async (companyId, userId, { pathId, itemId, completed }) => {
  const company = await Company.findById(companyId).select('settings.employeeHub.learningPaths').lean();
  const hasLesson = (company?.settings?.employeeHub?.learningPaths || []).some(
    (path) => path.id === pathId && path.published && (path.items || []).some((item) => item.id === itemId),
  );
  if (!hasLesson) {
    const error = new Error('Bài học không tồn tại hoặc chưa được xuất bản'); error.statusCode = 404; throw error;
  }
  const completionKey = `${pathId}:${itemId}`;
  const update = completed
    ? { $addToSet: { completedLearningItems: completionKey } }
    : { $pull: { completedLearningItems: completionKey } };
  const result = await User.updateOne({ _id: userId, companyId }, update);
  if (!result.matchedCount) {
    const error = new Error('Không tìm thấy tài khoản nhân viên'); error.statusCode = 404; throw error;
  }
  return { pathId, itemId, completed };
};

// [nat] Xử lý vote nhân viên cổng nhân viên khảo sát nội bộ (voteEmployeeHubSurvey)
export const voteEmployeeHubSurvey = async (companyId, surveyId, optionId, voterNonce) => {
  const now = new Date();
  const hash = surveyVoterHash(surveyId, voterNonce);
  const company = await Company.findById(companyId).select('settings.employeeHub.surveys').lean();
  const survey = company?.settings?.employeeHub?.surveys?.find((item) => item.id === surveyId && item.published);
  if (!survey || (survey.closesAt && new Date(survey.closesAt) <= now) || !survey.options?.some((option) => option.id === optionId)) {
    const error = new Error('Khảo sát không còn mở hoặc lựa chọn không hợp lệ.'); error.statusCode = 409; throw error;
  }
  if ((survey.voterHashes || []).includes(hash)) {
    const error = new Error('Trình duyệt này đã gửi câu trả lời cho khảo sát.'); error.statusCode = 409; throw error;
  }
  if ((survey.voterHashes || []).length >= 10000) {
    const error = new Error('Khảo sát đã đạt giới hạn phản hồi.'); error.statusCode = 409; throw error;
  }
  const update = await Company.updateOne({
    _id: companyId,
    'settings.employeeHub.surveys': mongoose.trusted({ $elemMatch: {
      id: surveyId, published: true, voterHashes: { $ne: hash }, 'options.id': optionId,
      $or: [{ closesAt: null }, { closesAt: { $gt: now } }],
    } }),
  }, {
    $inc: { 'settings.employeeHub.surveys.$[survey].options.$[option].votes': 1 },
    $push: { 'settings.employeeHub.surveys.$[survey].voterHashes': { $each: [hash], $slice: -10000 } },
  }, {
    arrayFilters: [
      { $and: [
        { 'survey.id': surveyId },
        { 'survey.published': true },
        { 'survey.voterHashes': { $ne: hash } },
        { $or: [{ 'survey.closesAt': null }, { 'survey.closesAt': { $gt: now } }] },
      ] },
      { 'option.id': optionId },
    ],
  });
  if (!update.modifiedCount) {
    const error = new Error('Khảo sát vừa đóng hoặc câu trả lời đã được ghi nhận.'); error.statusCode = 409; throw error;
  }
  return getEmployeeHub(companyId, voterNonce);
};

// [nat] Gửi anonymous nhân viên góp ý ẩn danh (submitAnonymousEmployeeFeedback)
export const submitAnonymousEmployeeFeedback = async (companyId, { category, message }) => {
  const now = new Date();
  const feedback = {
    id: randomUUID(),
    category,
    message: message.trim(),
    receivedOn: now.toISOString().slice(0, 10),
  };
  await Company.updateOne(
    { _id: companyId },
    { $push: { 'settings.employeeHub.anonymousFeedback': { $each: [feedback], $slice: -250 } } },
  );
  return { success: true };
};

// [nat] Cập nhật trang tuyển dụng content (updateCareerContent)
export const updateCareerContent = async (companyId, payload, currentUser) => {
  const company = await Company.findById(companyId).select('_id settings.careerContent.campaignBanners settings.careerContent.benefits settings.careerContent.faqs settings.careerContent.departmentHighlights settings.careerContent.products');
  if (!company) {
    const error = new Error('Doanh nghiệp không tồn tại');
    error.statusCode = 404;
    throw error;
  }

  const now = new Date();
  const newsArticles = payload.newsArticles.map((article) => ({
    ...article,
    publishedAt: article.status === 'PUBLISHED' ? (article.publishedAt || now) : null,
    updatedAt: now,
    updatedBy: currentUser.userId || currentUser.id,
  }));
  // Trình soạn thảo cũ có thể bỏ qua danh sách đội ngũ hoặc vài trường hồ sơ; truyền mảng rỗng [] rõ ràng sẽ xóa toàn bộ đội ngũ.
  const savedTeams = company.settings?.careerContent?.departmentHighlights || [];
  const departmentHighlights = payload.departmentHighlights?.map((team) => {
    const previous = savedTeams.find(item => String(item.departmentId) === team.departmentId.toLowerCase());
    const memberStory = team.memberStory ?? previous?.memberStory ?? '';
    const changed = memberStory !== previous?.memberStory;
    return {
      ...team,
      productsSummary: team.productsSummary ?? previous?.productsSummary ?? '',
      workEnvironment: team.workEnvironment ?? previous?.workEnvironment ?? '',
      memberStory,
      storyConsent: Boolean(memberStory && (team.storyConsent ?? (!changed && previous?.storyConsent))),
    };
  }) ?? savedTeams;
  const savedProducts = company.settings?.careerContent?.products || [];
  const products = payload.products?.map(product => {
    const previous = savedProducts.find(item => item.id === product.id);
    const videoUrl = product.videoUrl ?? previous?.videoUrl ?? '';
    return {
      ...product,
      technologies: [...new Set(product.technologies ?? previous?.technologies ?? [])],
      teamName: product.teamName ?? previous?.teamName ?? '',
      videoUrl,
      videoApproved: Boolean(videoUrl && (product.videoApproved ?? (previous?.videoUrl === videoUrl && previous?.videoApproved))),
    };
  }) ?? savedProducts;
  const careerContent = {
    ...payload,
    departmentHighlights,
    products,
    benefits: payload.benefits ?? company.settings?.careerContent?.benefits ?? [],
    faqs: payload.faqs ?? company.settings?.careerContent?.faqs ?? [],
    campaignBanners: payload.campaignBanners ?? company.settings?.careerContent?.campaignBanners ?? [],
    newsArticles,
  };

  await Company.updateOne(
    { _id: companyId },
    { $set: { 'settings.careerContent': careerContent } },
    { runValidators: true },
  );
  await AuditLog.create({
    companyId,
    userId: currentUser.userId || currentUser.id,
    action: AUDIT_ACTIONS.UPDATE_COMPANY_SETTINGS,
    details: {
      operation: 'UPDATE_CAREER_CONTENT',
      articleCount: newsArticles.length,
      publishedCount: newsArticles.filter((article) => article.status === 'PUBLISHED').length,
      publicOfficeStops: payload.officeTour.filter((stop) => stop.approvedForPublic).length,
      mediaCount: payload.mediaGallery.length,
      publicMediaCount: payload.mediaGallery.filter((item) => item.approvedForPublic).length,
    },
  });

  return getCareerContent(companyId);
};

// [nat] Lấy dữ liệu trang tuyển dụng campaign banners (getCareerCampaignBanners)
export const getCareerCampaignBanners = async (companyId) => {
  const company = await Company.findById(companyId).select('settings.careerContent.campaignBanners').lean();
  if (!company) {
    const error = new Error('Doanh nghiệp không tồn tại'); error.statusCode = 404; throw error;
  }
  return company.settings?.careerContent?.campaignBanners || [];
};

// [nat] Cập nhật trang tuyển dụng campaign banners (updateCareerCampaignBanners)
export const updateCareerCampaignBanners = async (companyId, campaignBanners, currentUser) => {
  const company = await Company.findById(companyId).select('settings.careerContent.campaignBanners').lean();
  if (!company) {
    const error = new Error('Doanh nghiệp không tồn tại'); error.statusCode = 404; throw error;
  }
  const existing = new Map((company.settings?.careerContent?.campaignBanners || []).map((campaign) => [campaign.id, campaign]));
  const now = new Date();
  const saved = campaignBanners.map((campaign) => ({
    ...campaign,
    createdAt: existing.get(campaign.id)?.createdAt || now,
    updatedAt: now,
  }));
  await Company.updateOne({ _id: companyId }, { $set: { 'settings.careerContent.campaignBanners': saved } }, { runValidators: true });
  await AuditLog.create({
    companyId,
    userId: currentUser.userId || currentUser.id,
    action: AUDIT_ACTIONS.UPDATE_COMPANY_SETTINGS,
    details: { operation: 'UPDATE_CAREER_CAMPAIGN_DRAFTS', draftCount: saved.length },
  });
  return saved;
};

/**
 * Lấy danh sách Nhật ký Kiểm toán của công ty (Chỉ dành cho Tổng Giám Đốc - CEO)
 */
export const getCompanyAuditLogs = async (companyId, { page = 1, limit = 30, action = '', from, to, employeeCode } = {}) => {
  const safeLimit = Math.min(Math.max(Number(limit) || 30, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const filter = { companyId };
  if (typeof action === 'string' && action.trim()) filter.action = action.trim();
  if (from || to) {
    const range = {};
    for (const [value, key] of [[from, '$gte'], [to, '$lt']]) {
      if (!value) continue;
      const date = new Date(value + 'T00:00:00+07:00');
      if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(date.getTime())) {
        throw Object.assign(new Error('Ngày tra cứu không hợp lệ.'), { statusCode: 400 });
      }
      if (key === '$lt') date.setUTCDate(date.getUTCDate() + 1);
      range[key] = date;
    }
    if (range.$gte >= range.$lt) throw Object.assign(new Error('Khoảng ngày không hợp lệ.'), { statusCode: 400 });
    filter.timestamp = mongoose.trusted(range);
  }
  if (typeof employeeCode === 'string' && employeeCode.trim()) {
    const actor = await User.findOne({ companyId, employeeCode: employeeCode.trim().toUpperCase() }).select('_id').lean();
    if (!actor) return { items: [], pagination: { page: safePage, limit: safeLimit, total: 0, totalPages: 1 } };
    filter.userId = actor._id;
  }

  const [items, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ timestamp: -1, _id: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .populate('userId', 'fullName employeeCode role')
      .populate('targetUserId', 'fullName employeeCode')
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
};
