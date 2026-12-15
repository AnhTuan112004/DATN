/**
 * [Thông báo & Kiểm toán] Tạo, lưu trữ và phát thông báo real-time qua Socket.io khi có đơn từ, chấm công hoặc lịch phỏng vấn mới.
 * @author nat
 */
import mongoose from 'mongoose';
import { Notification } from '../models/Notification.js';
import webpush from 'web-push';
import { User } from '../models/User.js';
import { ROLES } from '../config/constants.js';
import { emitToUser, emitToManagers } from '../socket.js';
import { tenantStore } from '../plugins/tenantPlugin.js';

/**
 * Tiện ích kích hoạt tenantStore nếu chưa có ngữ cảnh
 */
const runWithTenant = (companyId, fn) => {
  const current = tenantStore.getStore()?.companyId;
  if (current && current.toString() === companyId.toString()) {
    return fn();
  }
  return tenantStore.run({ companyId: companyId.toString() }, fn);
};

/**
 * Tạo bản ghi thông báo và phát sự kiện Socket.io thời gian thực
 */
export const createAndSendNotification = async ({
  companyId,
  userId,
  title,
  message,
  type = 'SYSTEM',
  data = {},
}) => {
  return runWithTenant(companyId, async () => {
    // 1. Tạo bản ghi Notification
    const notification = await Notification.create({
      companyId: new mongoose.Types.ObjectId(companyId),
      userId: new mongoose.Types.ObjectId(userId),
      title,
      message,
      type,
      data,
    });

    // 2. Tính số thông báo chưa đọc hiện tại của user
    const unreadCount = await Notification.countDocuments({
      companyId: new mongoose.Types.ObjectId(companyId),
      userId: new mongoose.Types.ObjectId(userId),
      isRead: false,
    });

    // 3. Phát socket event real-time tới room user
    emitToUser(companyId, userId, 'notification', notification);
    emitToUser(companyId, userId, 'unread_count_update', { count: unreadCount });

    const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey, VAPID_SUBJECT: subject } = process.env;
    if (publicKey && privateKey && subject) {
      void User.findById(userId).select('_id +refreshTokens').lean().then(user =>
        Promise.allSettled((user?.refreshTokens || []).filter(s => !s.rotatedAt && s.expiresAt > new Date() && s.pushDevice?.endpoint)
          .map(s => webpush.sendNotification(s.pushDevice, 'notification', { TTL: 300, timeout: 5000,
            vapidDetails: { publicKey, privateKey, subject } }))))
        .catch(() => console.warn('Push delivery unavailable'));
    }
    return notification;
  });
};

/**
 * Chỉ gửi mã tham chiếu. Lời nhắn của ứng viên nằm trong hồ sơ tuyển dụng.
 */
export const notifyInterviewResponse = async ({ companyId, jobId, candidateId, status }) => {
  const recipients = await runWithTenant(companyId, () => User.find({
    companyId, isActive: true, role: mongoose.trusted({ $in: [ROLES.HR_MANAGER, ROLES.CEO] }),
  }).select('_id role').lean().exec());
  const hr = recipients.filter(user => user.role === ROLES.HR_MANAGER);
  const decision = { ACCEPT: 'Ứng viên nhận lời mời', DECLINE: 'Ứng viên từ chối lời mời', DELETE_REQUEST: 'Ứng viên yêu cầu xóa dữ liệu' }[status];
  const needsAction = !!decision || status === 'RESCHEDULE_REQUESTED';
  await Promise.all((hr.length ? hr : recipients).map(user => createAndSendNotification({
    companyId, userId: user._id, type: 'INTERVIEW_RESPONSE',
    title: decision || (needsAction ? 'Đề nghị đổi lịch phỏng vấn' : 'Đã xác nhận lịch phỏng vấn'),
    message: decision ? 'Mở hồ sơ ứng tuyển để xử lý phản hồi.' : needsAction ? 'Mở hồ sơ để xem đề nghị và sắp xếp lịch mới.' : 'Ứng viên đã xác nhận tham dự. Mở hồ sơ để xem lịch.',
    data: { jobId: String(jobId), candidateId: String(candidateId), status, needsAction },
  })));
};

// [nat] Lấy dữ liệu thông báo (getNotifications)
export const getNotifications = async ({ companyId, userId, query = {} }) => {
  return runWithTenant(companyId, async () => {
    await releaseDueReminders({ companyId, userId });
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = {
      companyId: new mongoose.Types.ObjectId(companyId),
      userId: new mongoose.Types.ObjectId(userId),
      $or: [{ remindAt: null }, { remindAt: mongoose.trusted({ $exists: false }) }],
    };

    if (query.isRead !== undefined && query.isRead !== '') {
      filter.isRead = query.isRead === 'true' || query.isRead === true;
    }

    if (query.type) {
      filter.type = query.type;
    }
    if (query.isImportant !== undefined && query.isImportant !== '') {
      filter.isImportant = query.isImportant === 'true' || query.isImportant === true;
    }

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({
        companyId: new mongoose.Types.ObjectId(companyId),
        userId: new mongoose.Types.ObjectId(userId),
        isRead: false,
      }),
    ]);

    return {
      notifications,
      unreadCount,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  });
};

/**
 * Lấy số lượng thông báo chưa đọc
 */
export const getUnreadCount = async ({ companyId, userId }) => {
  return runWithTenant(companyId, async () => {
    await releaseDueReminders({ companyId, userId });
    const count = await Notification.countDocuments({
      companyId: new mongoose.Types.ObjectId(companyId),
      userId: new mongoose.Types.ObjectId(userId),
      isRead: false,
    });
    return count;
  });
};

const releaseDueReminders = async ({ companyId, userId }) => {
  const baseScope = {
    companyId: new mongoose.Types.ObjectId(companyId),
    userId: new mongoose.Types.ObjectId(userId),
  };
  const scope = {
    ...baseScope,
    remindAt: mongoose.trusted({ $lte: new Date() }),
  };
  const due = await Notification.find(scope).sort({ remindAt: 1 }).limit(100).lean();
  if (!due.length) return;
  for (const item of due) {
    const updated = await Notification.findOneAndUpdate(
      { _id: item._id, ...scope },
      { $set: { remindAt: null, isRead: false } },
      { new: true }
    ).lean();
    if (updated) emitToUser(companyId, userId, 'notification', updated);
  }
  const unreadCount = await Notification.countDocuments({ ...baseScope, isRead: false, remindAt: null });
  emitToUser(companyId, userId, 'unread_count_update', { count: unreadCount });
};

// [nat] Thiết lập thông báo important (setNotificationImportant)
export const setNotificationImportant = async ({ companyId, userId, notificationId, isImportant }) => {
  return runWithTenant(companyId, async () => {
    const notification = await Notification.findOneAndUpdate(
      { _id: new mongoose.Types.ObjectId(notificationId), companyId: new mongoose.Types.ObjectId(companyId), userId: new mongoose.Types.ObjectId(userId) },
      { $set: { isImportant } },
      { new: true }
    ).lean();
    if (!notification) {
      const error = new Error('Thông báo không tồn tại hoặc không thuộc quyền sở hữu');
      error.statusCode = 404;
      throw error;
    }
    emitToUser(companyId, userId, 'notification_updated', notification);
    return notification;
  });
};

// [nat] Xử lý snooze thông báo (snoozeNotification)
export const snoozeNotification = async ({ companyId, userId, notificationId, remindAt }) => {
  return runWithTenant(companyId, async () => {
    const notification = await Notification.findOneAndUpdate(
      { _id: new mongoose.Types.ObjectId(notificationId), companyId: new mongoose.Types.ObjectId(companyId), userId: new mongoose.Types.ObjectId(userId) },
      { $set: { remindAt, isRead: true } },
      { new: true }
    ).lean();
    if (!notification) {
      const error = new Error('Thông báo không tồn tại hoặc không thuộc quyền sở hữu');
      error.statusCode = 404;
      throw error;
    }
    const unreadCount = await Notification.countDocuments({ companyId, userId, isRead: false });
    emitToUser(companyId, userId, 'unread_count_update', { count: unreadCount });
    return { notification, unreadCount };
  });
};

/**
 * Đánh dấu 1 thông báo là đã đọc
 */
export const markAsRead = async ({ companyId, userId, notificationId }) => {
  return runWithTenant(companyId, async () => {
    const notification = await Notification.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(notificationId),
        companyId: new mongoose.Types.ObjectId(companyId),
        userId: new mongoose.Types.ObjectId(userId),
      },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      const error = new Error('Thông báo không tồn tại hoặc không thuộc quyền sở hữu');
      error.statusCode = 404;
      throw error;
    }

    const unreadCount = await Notification.countDocuments({
      companyId: new mongoose.Types.ObjectId(companyId),
      userId: new mongoose.Types.ObjectId(userId),
      isRead: false,
    });

    emitToUser(companyId, userId, 'unread_count_update', { count: unreadCount });

    return { notification, unreadCount };
  });
};

/**
 * Đánh dấu tất cả thông báo của người dùng là đã đọc
 */
export const markAllAsRead = async ({ companyId, userId }) => {
  return runWithTenant(companyId, async () => {
    await Notification.updateMany(
      {
        companyId: new mongoose.Types.ObjectId(companyId),
        userId: new mongoose.Types.ObjectId(userId),
        isRead: false,
      },
      { isRead: true }
    );

    emitToUser(companyId, userId, 'unread_count_update', { count: 0 });

    return { success: true, unreadCount: 0 };
  });
};

/**
 * Xóa một thông báo
 */
export const deleteNotification = async ({ companyId, userId, notificationId }) => {
  return runWithTenant(companyId, async () => {
    const result = await Notification.findOneAndDelete({
      _id: new mongoose.Types.ObjectId(notificationId),
      companyId: new mongoose.Types.ObjectId(companyId),
      userId: new mongoose.Types.ObjectId(userId),
    });

    if (!result) {
      const error = new Error('Thông báo không tồn tại');
      error.statusCode = 404;
      throw error;
    }

    const unreadCount = await Notification.countDocuments({
      companyId: new mongoose.Types.ObjectId(companyId),
      userId: new mongoose.Types.ObjectId(userId),
      isRead: false,
    });

    emitToUser(companyId, userId, 'unread_count_update', { count: unreadCount });

    return { success: true, unreadCount };
  });
};
