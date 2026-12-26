/**
 * [Chấm công & FaceID Kiosk] Mã hóa/giải mã AES-256-GCM vector khuôn mặt, lưu phiên bản model/chính sách đồng ý và xóa sạch mẫu sinh trắc học.
 * @author nat
 */
import { withFaceWriteLock } from './faceWriteLock.js';
import { z } from 'zod';
import mongoose from 'mongoose';
import { FaceTemplate, User, AuditLog } from '../models/index.js';
import { decryptDescriptors, encryptDescriptors } from '../models/FaceTemplate.js';
import { AUDIT_ACTIONS } from '../config/constants.js';
import { calculateCosineDistance, calculateEuclideanDistance, MATCHING_THRESHOLDS } from './faceMatchingService.js';
import { createAndSendNotification } from './notificationService.js';

async function checkOtherFaces(companyId, targetUserId, samples) {
  assertConsistentSamples(samples);
  const others = await FaceTemplate.find({ companyId, userId: mongoose.trusted({ $ne: targetUserId }) })
    .select('userId encryptedPayload +descriptors +pendingEncryptedPayload');
  for (const template of others) {
    const active = template.getDecryptedDescriptors() || [];
    const pending = template.pendingEncryptedPayload ? decryptDescriptors(template.pendingEncryptedPayload) : [];
    for (const stored of [...active, ...pending]) {
      if (samples.some(sample =>
        calculateEuclideanDistance(sample, stored) <= MATCHING_THRESHOLDS.EUCLIDEAN_MAX &&
        calculateCosineDistance(sample, stored) <= MATCHING_THRESHOLDS.COSINE_MAX)) {
        throw Object.assign(new Error('Khuôn mặt này đã được đăng ký cho một tài khoản khác.'), {
          statusCode: 409, code: 'DUPLICATE_FACE_TEMPLATE',
        });
      }
    }
  }
}

function assertConsistentSamples(samples) {
  for (const [i, sample] of samples.entries()) {
    for (const other of samples.slice(i + 1)) {
      if (sample.every((value, index) => value === other[index])) {
        throw Object.assign(new Error('Có mẫu khuôn mặt trùng hệt nhau. Hãy chụp lại ở các góc khác nhau.'), {
          statusCode: 422, code: 'REPEATED_FACE_SAMPLE',
        });
      }
      if (!(calculateEuclideanDistance(sample, other) <= MATCHING_THRESHOLDS.EUCLIDEAN_MAX &&
            calculateCosineDistance(sample, other) <= MATCHING_THRESHOLDS.COSINE_MAX)) {
        throw Object.assign(new Error('Các mẫu khuôn mặt không khớp. Vui lòng lấy lại toàn bộ mẫu của cùng một người.'), {
          statusCode: 422, code: 'INCONSISTENT_FACE_SAMPLES',
        });
      }
    }
  }
}

// Schema xác thực dữ liệu lấy mẫu sinh trắc học theo Luật BVDLCN 91/2025/QH15
export const enrollFaceSchema = z.object({
  descriptors: z
    .array(
      z.array(z.number().refine((n) => Number.isFinite(n), 'Descriptor value must be a finite number'))
        .length(128, 'Mỗi vector embedding phải có chính xác 128 chiều')
    )
    .min(3, 'Cần tối thiểu 3 mẫu khuôn mặt để đảm bảo độ tin cậy nhận diện')
    .max(5, 'Tối đa thu thập 5 mẫu khuôn mặt'),
  hasConsent: z.literal(true, {
    errorMap: () => ({ message: 'Chủ thể dữ liệu bắt buộc phải xác nhận đồng ý theo Điều 13 Luật BVDLCN 91/2025/QH15' }),
  }),
  subjectConsentConfirmed: z.literal(true, {
    errorMap: () => ({ message: 'Nhân viên cần trực tiếp xác nhận đồng ý trên màn hình đăng ký' }),
  }),
  hrWitnessConfirmed: z.boolean(),
  consentPolicyVersion: z.string().min(1).default('v2026.1'),
  modelName: z.string().default('face-api-ssd-mobilenetv1'),
  modelVersion: z.string().default('1.0'),
}).strict();

/**
 * Lấy trạng thái đăng ký sinh trắc học của nhân viên
 * Projection an toàn tuyệt đối: Tuyệt đối KHÔNG trả về descriptors hay encryptedPayload
 */
export const getFaceStatus = async (companyId, targetUserId) => {
  const user = await User.findOne({ _id: targetUserId, companyId });
  if (!user) {
    const error = new Error('Không tìm thấy nhân viên trong công ty');
    error.statusCode = 404;
    error.status = 404;
    throw error;
  }

  const template = await FaceTemplate.findOne({ companyId, userId: targetUserId })
    .select('companyId userId descriptors encryptedPayload sampleCount vectorDimension modelName modelVersion hasConsent consentTimestamp consentWitnessedBy consentWitnessedAt consentPolicyVersion registeredAt enrolledBy pendingSampleCount pendingRequestedBy pendingRequestId pendingRequestedAt')
    .select('+descriptors')
    .lean();

  if (!template) {
    return {
      hasFaceRegistered: false,
      sampleCount: 0,
      vectorDimension: 128,
      consent: null,
    };
  }

  let enrolledByInfo = null;
  if (template.enrolledBy) {
    enrolledByInfo = await User.findOne({ _id: template.enrolledBy, companyId })
      .select('fullName employeeCode role')
      .lean();
  }

  return {
    hasFaceRegistered: Boolean(template.hasConsent && (template.encryptedPayload || template.descriptors?.length)),
    sampleCount: template.hasConsent ? (template.sampleCount || template.descriptors?.length || 0) : 0,
    vectorDimension: template.vectorDimension || 128,
    modelName: template.modelName || 'face-api-ssd-mobilenetv1',
    modelVersion: template.modelVersion || '1.0',
    pendingRequest: template.pendingRequestedAt ? {
      // Hồ sơ chờ từ trước khi có mã yêu cầu dùng ID của bản ghi cho lần duyệt này.
      requestId: String(template.pendingRequestId ?? template._id),
      status: 'PENDING',
      sampleCount: template.pendingSampleCount || 0,
      requestedAt: template.pendingRequestedAt,
      requestedBy: template.pendingRequestedBy ? String(template.pendingRequestedBy) : null,
    } : null,
    consent: {
      hasConsent: template.hasConsent,
      consentTimestamp: template.consentTimestamp,
      consentWitnessedAt: template.consentWitnessedAt,
      consentWitnessedBy: template.consentWitnessedBy,
      consentPolicyVersion: template.consentPolicyVersion,
      registeredAt: template.registeredAt,
      enrolledBy: enrolledByInfo
        ? {
            _id: enrolledByInfo._id,
            fullName: enrolledByInfo.fullName,
            employeeCode: enrolledByInfo.employeeCode,
            role: enrolledByInfo.role,
          }
        : null,
    },
  };
};

/**
 * Thực hiện lấy mẫu trực tiếp có HR giám sát tại văn phòng
 * Mã hóa AES-256-GCM lưu trữ tại FaceTemplate, ghi AuditLog bảo mật
 */
export const enrollFace = async (companyId, targetUserId, payload, hrUser, reqInfo = {}) =>
  withFaceWriteLock(companyId, assertLease =>
    enrollLocked(companyId, targetUserId, payload, hrUser, reqInfo, assertLease));

async function enrollLocked(companyId, targetUserId, payload, hrUser, reqInfo, assertLease) {
  const validated = enrollFaceSchema.parse(payload);
  const actorId = hrUser.userId || hrUser._id;
  const isHrOrCeo = ['CEO', 'HR_MANAGER'].includes(hrUser.role);
  const isSelf = String(actorId) === String(targetUserId);
  if (!isHrOrCeo && !isSelf) {
    const error = new Error('Bạn chỉ có thể gửi yêu cầu đăng ký khuôn mặt cho chính mình');
    error.statusCode = 403;
    throw error;
  }
  if (isHrOrCeo && !validated.hrWitnessConfirmed) {
    const error = new Error('CEO/HR cần xác nhận đã trực tiếp chứng kiến sự đồng ý của nhân viên');
    error.statusCode = 400;
    throw error;
  }

  const targetUser = await User.findOne({ _id: targetUserId, companyId, isActive: true });
  if (!targetUser) {
    const error = new Error('Không tìm thấy nhân viên trong công ty');
    error.statusCode = 404;
    error.status = 404;
    throw error;
  }

  await checkOtherFaces(companyId, targetUserId, validated.descriptors);

  // Mã hóa vector embedding tại tầng ứng dụng bằng AES-256-GCM.
  const encryptedPayload = encryptDescriptors(validated.descriptors);

  // Nhân viên tự gửi mẫu: lưu vào vùng chờ mã hóa, tuyệt đối không thay mẫu đang chấm công.
  if (!isHrOrCeo) {
    const now = new Date();
    const current = await FaceTemplate.findOne({ companyId, userId: targetUserId });
    if (current?.pendingRequestedAt) {
      const error = new Error('Đã có yêu cầu đăng ký khuôn mặt đang chờ HR xét duyệt');
      error.statusCode = 409;
      error.code = 'FACE_ENROLLMENT_PENDING';
      throw error;
    }
    const reviewers = await User.find({ companyId, isActive: true, role: mongoose.trusted({ $in: ['CEO', 'HR_MANAGER'] }) }).select('_id').lean();
    if (reviewers.length === 0) {
      const error = new Error('Chưa có CEO/HR đang hoạt động để nhận và duyệt yêu cầu FaceID.');
      error.statusCode = 503;
      throw error;
    }
    assertLease();
    await FaceTemplate.findOneAndUpdate(
      { companyId, userId: targetUserId },
      { $set: {
        pendingEncryptedPayload: encryptedPayload,
        pendingSampleCount: validated.descriptors.length,
        pendingRequestedBy: actorId,
        pendingRequestId: new mongoose.Types.ObjectId(),
        pendingRequestedAt: now,
        pendingConsentTimestamp: now,
        pendingConsentPolicyVersion: validated.consentPolicyVersion,
        pendingModelName: validated.modelName,
        pendingModelVersion: validated.modelVersion,
      }, $setOnInsert: { hasConsent: false, vectorDimension: 128 } },
      { upsert: true, new: true, runValidators: true }
    );
    await Promise.all(reviewers.map((reviewer) => createAndSendNotification({
      companyId,
      userId: reviewer._id,
      type: 'FACE_ENROLLMENT_REQUEST',
      title: 'Yêu cầu đăng ký FaceID chờ duyệt',
      message: `${targetUser.fullName} (${targetUser.employeeCode}) đã gửi mẫu khuôn mặt. Mở hồ sơ nhân viên để duyệt hoặc từ chối.`,
      data: { targetUserId: String(targetUserId), needsAction: true },
    })));
    await AuditLog.create({
      companyId,
      userId: actorId,
      action: AUDIT_ACTIONS.ENROLL_BIOMETRIC_FACE,
      ipAddress: reqInfo.ip || null,
      userAgent: reqInfo.userAgent || null,
      details: {
        targetUserId,
        targetEmployeeCode: targetUser.employeeCode,
        stage: 'REQUESTED_PENDING_APPROVAL',
        subjectConsentConfirmed: validated.subjectConsentConfirmed,
        sampleCount: validated.descriptors.length,
      },
    });
    return {
      success: true,
      message: 'Đã gửi yêu cầu đăng ký khuôn mặt. Mẫu chỉ được kích hoạt sau khi CEO/HR duyệt.',
      data: { hasFaceRegistered: Boolean(current?.hasConsent), pendingApproval: true, sampleCount: validated.descriptors.length },
    };
  }

  // Lưu hoặc cập nhật FaceTemplate của nhân viên
  assertLease();
  const template = await FaceTemplate.findOneAndUpdate(
    { companyId, userId: targetUserId },
    {
      $set: {
        encryptedPayload,
        sampleCount: validated.descriptors.length,
        modelName: validated.modelName,
        modelVersion: validated.modelVersion,
        vectorDimension: 128,
        hasConsent: true,
        consentTimestamp: new Date(),
        consentWitnessedBy: actorId,
        consentWitnessedAt: new Date(),
        consentPolicyVersion: validated.consentPolicyVersion,
        enrolledBy: actorId,
        pendingEncryptedPayload: null,
        pendingSampleCount: 0,
        pendingRequestedBy: null,
        pendingRequestId: null,
        pendingRequestedAt: null,
        pendingConsentTimestamp: null,
        pendingConsentPolicyVersion: null,
        pendingModelName: null,
        pendingModelVersion: null,
        registeredAt: new Date(),
      },
    },
    { upsert: true, new: true, runValidators: true }
  );

  // Ghi AuditLog tuân thủ Luật BVDLCN: Tuyệt đối CẤM ghi vector vào log
  await AuditLog.create({
    companyId,
    userId: actorId,
    action: AUDIT_ACTIONS.ENROLL_BIOMETRIC_FACE,
    ipAddress: reqInfo.ip || null,
    userAgent: reqInfo.userAgent || null,
    details: {
      targetUserId,
      targetEmployeeCode: targetUser.employeeCode,
      targetFullName: targetUser.fullName,
      enrolledBy: actorId,
      consentPolicyVersion: validated.consentPolicyVersion,
      subjectConsentConfirmed: validated.subjectConsentConfirmed,
      consentWitnessedBy: actorId,
      sampleCount: validated.descriptors.length,
      vectorDimension: 128,
      legalBasis: 'Khoản 1 Điều 11 & Điều 13 Luật BVDLCN 91/2025/QH15',
    },
  });

  return {
    success: true,
    message: `Đã hoàn tất đăng ký sinh trắc học ${validated.descriptors.length} mẫu khuôn mặt có HR giám sát`,
    data: {
      hasFaceRegistered: true,
      sampleCount: validated.descriptors.length,
      consentPolicyVersion: validated.consentPolicyVersion,
      registeredAt: template.registeredAt,
    },
  };
};

/** CEO/HR duyệt hoặc từ chối yêu cầu FaceID do nhân viên tự gửi. */
export const reviewFaceEnrollment = async (companyId, targetUserId, reviewer, decision, reqInfo = {}) =>
  withFaceWriteLock(companyId, assertLease =>
    reviewLocked(companyId, targetUserId, reviewer, decision, reqInfo, assertLease));

async function reviewLocked(companyId, targetUserId, reviewer, decision, reqInfo, assertLease) {
  const targetUser = await User.findOne({ _id: targetUserId, companyId, isActive: true }).select('_id fullName employeeCode');
  const template = await FaceTemplate.findOne({ companyId, userId: targetUserId })
    .select('+pendingEncryptedPayload pendingSampleCount pendingRequestedBy pendingRequestId pendingRequestedAt pendingConsentTimestamp pendingConsentPolicyVersion pendingModelName pendingModelVersion');
  if (!targetUser || !template?.pendingRequestedAt || !template.pendingEncryptedPayload) {
    const error = new Error('Không tìm thấy yêu cầu FaceID đang chờ duyệt');
    error.statusCode = 404;
    throw error;
  }

  if (reqInfo.requestId !== String(template.pendingRequestId ?? template._id)) {
    throw Object.assign(new Error('Yêu cầu FaceID đã thay đổi. Hãy tải lại hồ sơ trước khi duyệt.'), {
      statusCode: 409, code: 'STALE_FACE_REQUEST',
    });
  }
  const pendingFilter = {
    _id: template._id, companyId, pendingRequestId: template.pendingRequestId ?? null,
    pendingRequestedAt: template.pendingRequestedAt,
  };

  if (decision === 'APPROVE') {
    const pendingEncryptedPayload = template.pendingEncryptedPayload;
    const pendingDescriptors = decryptDescriptors(pendingEncryptedPayload);
    await checkOtherFaces(companyId, targetUserId, pendingDescriptors);
    assertLease();
    const updateResult = await FaceTemplate.updateOne(pendingFilter, {
      $set: {
        encryptedPayload: pendingEncryptedPayload,
        sampleCount: template.pendingSampleCount,
        modelName: template.pendingModelName || 'face-api-ssd-mobilenetv1',
        modelVersion: template.pendingModelVersion || '1.0',
        vectorDimension: 128,
        hasConsent: true,
        consentTimestamp: template.pendingConsentTimestamp || new Date(),
        consentWitnessedBy: reviewer.userId || reviewer._id,
        consentWitnessedAt: new Date(),
        consentPolicyVersion: template.pendingConsentPolicyVersion || 'v2026.1',
        enrolledBy: reviewer.userId || reviewer._id,
        registeredAt: new Date(),
      },
      $unset: {
        pendingEncryptedPayload: 1, pendingSampleCount: 1, pendingRequestedBy: 1,
        pendingRequestId: 1, pendingRequestedAt: 1, pendingConsentTimestamp: 1, pendingConsentPolicyVersion: 1,
        pendingModelName: 1, pendingModelVersion: 1,
      },
    });
    if (updateResult.matchedCount !== 1) {
      const error = new Error('Yêu cầu FaceID đã được xử lý ở nơi khác. Hãy tải lại hồ sơ.');
      error.statusCode = 409;
      throw error;
    }
  } else {
    assertLease();
    const updateResult = await FaceTemplate.updateOne(pendingFilter, {
      $unset: {
        pendingEncryptedPayload: 1, pendingSampleCount: 1, pendingRequestedBy: 1,
        pendingRequestId: 1, pendingRequestedAt: 1, pendingConsentTimestamp: 1, pendingConsentPolicyVersion: 1,
        pendingModelName: 1, pendingModelVersion: 1,
      },
    });
    if (updateResult.matchedCount !== 1) {
      const error = new Error('Yêu cầu FaceID đã được xử lý ở nơi khác. Hãy tải lại hồ sơ.');
      error.statusCode = 409;
      throw error;
    }
  }

  await AuditLog.create({
    companyId,
    userId: reviewer.userId || reviewer._id,
    action: AUDIT_ACTIONS.ENROLL_BIOMETRIC_FACE,
    ipAddress: reqInfo.ip || null,
    userAgent: reqInfo.userAgent || null,
    details: {
      targetUserId,
      targetEmployeeCode: targetUser.employeeCode,
      decision,
      requestId: reqInfo.requestId,
      reviewedBy: reviewer.userId || reviewer._id,
      sampleCount: template.pendingSampleCount,
      subjectConsentConfirmed: Boolean(template.pendingConsentTimestamp),
      legalBasis: 'Luật BVDLCN 91/2025/QH15',
    },
  });
  await createAndSendNotification({
    companyId,
    userId: template.pendingRequestedBy,
    type: 'FACE_ENROLLMENT_REQUEST',
    title: decision === 'APPROVE' ? 'FaceID đã được duyệt' : 'Yêu cầu FaceID chưa được duyệt',
    message: decision === 'APPROVE' ? 'Mẫu khuôn mặt đã được kích hoạt để dùng tại Kiosk.' : 'HR đã từ chối yêu cầu FaceID. Hãy liên hệ HR để biết thêm chi tiết.',
    data: { targetUserId: String(targetUserId), decision, needsAction: false },
  });
  return { success: true, decision, message: decision === 'APPROVE' ? 'Đã duyệt và kích hoạt mẫu khuôn mặt.' : 'Đã từ chối và xóa mẫu chờ duyệt.' };
};

/**
 * Quyền rút lại sự đồng ý & Xóa vĩnh viễn mẫu khuôn mặt
 * Tuân thủ Khoản 2 Điều 14 Luật BVDLCN 91/2025/QH15
 */
export const revokeFaceConsent = async (companyId, targetUserId, currentUser, reqInfo = {}) => {
  const targetUser = await User.findOne({ _id: targetUserId, companyId });
  if (!targetUser) {
    const error = new Error('Không tìm thấy nhân viên trong công ty');
    error.statusCode = 404;
    error.status = 404;
    throw error;
  }

  // Xóa vĩnh viễn document trong collection faceTemplates
  const result = await withFaceWriteLock(companyId, () => FaceTemplate.deleteOne({ companyId, userId: targetUserId }));

  // Ghi AuditLog thu hồi đồng ý
  await AuditLog.create({
    companyId,
    userId: currentUser.userId || currentUser._id,
    action: AUDIT_ACTIONS.REVOKE_BIOMETRIC_CONSENT,
    ipAddress: reqInfo.ip || null,
    userAgent: reqInfo.userAgent || null,
    details: {
      targetUserId,
      targetEmployeeCode: targetUser.employeeCode,
      targetFullName: targetUser.fullName,
      revokedBy: currentUser.userId || currentUser._id,
      deletedCount: result.deletedCount,
      legalBasis: 'Khoản 2 Điều 14 Luật BVDLCN 91/2025/QH15 (Quyền rút lại sự đồng ý)',
    },
  });

  return {
    success: true,
    deleted: result.deletedCount > 0,
    message: 'Đã rút lại sự đồng ý và xóa vĩnh viễn dữ liệu sinh trắc học khuôn mặt theo Luật BVDLCN 91/2025/QH15',
  };
};
