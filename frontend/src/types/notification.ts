/**
 * [Kiểu dữ liệu TypeScript] Định nghĩa kiểu dữ liệu Thông báo hệ thống real-time.
 * @author nat
 */
export type NotificationType =
  | 'INTERVIEW_RESPONSE'
  | 'SYSTEM'
  | 'LEAVE_REQUEST'
  | 'ATTENDANCE_ALERT'
  | 'CONTRACT_EXPIRY'
  | 'PAYROLL_READY'
  | 'ROLE_PROPOSAL'
  | 'TRANSFER_PROPOSAL'
  | 'FACE_ENROLLMENT_REQUEST';

export interface NotificationItem {
  _id: string;
  companyId: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  isImportant?: boolean;
  remindAt?: string | null;
  data?: {
    leaveRequestId?: string;
    jobId?: string;
    candidateId?: string;
    needsAction?: boolean;
    status?: string;
    type?: string;
    [key: string]: any;
  };
  createdAt: string;
  updatedAt: string;
}

export interface NotificationListResponse {
  success: boolean;
  data: NotificationItem[];
  unreadCount: number;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface NotificationParams {
  page?: number;
  limit?: number;
  isRead?: boolean | string;
  type?: NotificationType | string;
}
