/**
 * [Thông báo & Kiểm toán] Định tuyến API danh sách thông báo, đánh dấu đã đọc và đếm số thông báo chưa đọc.
 * @author nat
 */
import express from 'express';
import { authenticate } from '../middleware/auth.js';
import * as notificationController from '../controllers/notificationController.js';

const router = express.Router();

// Mọi endpoint thông báo đều yêu cầu đăng nhập hợp lệ
router.use(authenticate);

// Lấy danh sách thông báo của người dùng hiện tại (có phân trang)
router.get('/', notificationController.listNotifications);

// Đếm số lượng thông báo chưa đọc (hiển thị trên chuông góc phải)
router.get('/unread-count', notificationController.getUnreadCount);

// Đánh dấu toàn bộ thông báo là đã đọc
router.patch('/read-all', notificationController.markAllAsRead);

// Đánh dấu 1 thông báo cụ thể là đã đọc
router.patch('/:id/read', notificationController.markAsRead);

// [nat] API PATCH /:id/important
router.patch('/:id/important', notificationController.setImportant);
// [nat] API PATCH /:id/snooze
router.patch('/:id/snooze', notificationController.snooze);

// Xóa 1 thông báo
router.delete('/:id', notificationController.deleteNotification);

export default router;
