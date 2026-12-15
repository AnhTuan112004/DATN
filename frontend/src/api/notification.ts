/**
 * [Tầng gọi API] Các hàm gọi API lấy danh sách thông báo và đánh dấu đã đọc.
 * @author nat
 */
import { apiClient } from './client';
import {
  NotificationItem,
  NotificationListResponse,
  NotificationParams,
} from '../types/notification';

/**
 * Lấy danh sách thông báo của người dùng hiện tại
 */
export const getNotificationsApi = async (
  params?: NotificationParams
): Promise<NotificationListResponse> => {
  const response = await apiClient.get<NotificationListResponse>('/notifications', {
    params,
  });
  return response.data;
};

/**
 * Đánh dấu 1 thông báo là đã đọc
 */
export const markNotificationAsReadApi = async (
  id: string
): Promise<{ success: boolean; data: NotificationItem; unreadCount: number }> => {
  const response = await apiClient.patch<{
    success: boolean;
    data: NotificationItem;
    unreadCount: number;
  }>(`/notifications/${id}/read`);
  return response.data;
};

// [nat] Thiết lập thông báo important api (setNotificationImportantApi)
export const setNotificationImportantApi = async (id: string, isImportant: boolean) => {
  const response = await apiClient.patch<{ success: boolean; data: NotificationItem }>(
    `/notifications/${id}/important`, { isImportant }
  );
  return response.data;
};

// [nat] Xử lý snooze thông báo api (snoozeNotificationApi)
export const snoozeNotificationApi = async (id: string, remindAt: string) => {
  const response = await apiClient.patch<{ success: boolean; data: NotificationItem; unreadCount: number }>(
    `/notifications/${id}/snooze`, { remindAt }
  );
  return response.data;
};

/**
 * Đánh dấu tất cả thông báo là đã đọc
 */
export const markAllNotificationsAsReadApi = async (): Promise<{
  success: boolean;
  unreadCount: number;
}> => {
  const response = await apiClient.patch<{
    success: boolean;
    unreadCount: number;
  }>('/notifications/read-all');
  return response.data;
};
