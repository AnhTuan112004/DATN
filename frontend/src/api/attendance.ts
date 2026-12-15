/**
 * [Tầng gọi API] Các hàm gọi API chấm công GPS, lịch sử công và báo cáo chuyên cần.
 * @author nat
 */
import { apiClient } from './client';
import {
  GpsCheckInPayload,
  GpsCheckInResponse,
  TodayAttendanceData,
  AttendanceHistoryItem,
} from '../types/attendance';

export const attendanceApi = {
  getCompanyTodaySummary: async (): Promise<{ success: boolean; data: { date: string; activeEmployees: number; checkedIn: number; checkedOut: number; late: number; withoutCheckInRecord: number } }> => {
    const res = await apiClient.get('/attendance/company-today');
    return res.data;
  },
  /**
   * Điểm danh di động qua GPS Geofencing
   */
  checkInGps: async (payload: GpsCheckInPayload): Promise<GpsCheckInResponse> => {
    const res = await apiClient.post<GpsCheckInResponse>('/attendance/gps', payload);
    return res.data;
  },

  /**
   * Lấy trạng thái điểm danh hôm nay của cá nhân
   */
  getTodayAttendance: async (): Promise<{ success: boolean; data: TodayAttendanceData }> => {
    const res = await apiClient.get<{ success: boolean; data: TodayAttendanceData }>('/attendance/today');
    return res.data;
  },

  /**
   * Lấy lịch sử điểm danh của cá nhân
   */
  getMyAttendanceHistory: async (
    limit: number = 30
  ): Promise<{ success: boolean; data: AttendanceHistoryItem[] }> => {
    const res = await apiClient.get<{ success: boolean; data: AttendanceHistoryItem[] }>(
      '/attendance/my-history',
      {
        params: { limit },
      }
    );
    return res.data;
  },
};
