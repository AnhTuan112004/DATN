/**
 * [Chấm công & FaceID Kiosk] Tổng hợp công thực tế, số lần đi muộn, giờ OT và biểu đồ chuyên cần theo ngày/tháng.
 * @author nat
 */
import { attendanceDay } from './attendanceClock.js';
import mongoose from 'mongoose';
import { AttendanceLog, User } from '../models/index.js';
import { tenantStore } from '../plugins/tenantPlugin.js';

const runWithTenant = (companyId, fn) => {
  const currentTenant = tenantStore.getStore()?.companyId?.toString();
  const targetTenant = companyId?.toString();
  if (!targetTenant) throw new Error('SECURITY_ERROR: Missing tenant context for attendance summary');
  if (currentTenant === targetTenant) return fn();
  return tenantStore.run({ companyId: targetTenant }, fn);
};

// [nat] Lấy dữ liệu công ty today chấm công tóm tắt (getCompanyTodayAttendanceSummary)
export const getCompanyTodayAttendanceSummary = async (companyId, { departmentIds = null } = {}) => runWithTenant(companyId, async () => {
  const date = attendanceDay();
  const departmentFilter = Array.isArray(departmentIds) ? { departmentId: mongoose.trusted({ $in: departmentIds }) } : {};
  const scopedUsers = Array.isArray(departmentIds)
    ? await User.find({ isActive: true, ...departmentFilter }).select('_id').lean()
    : null;
  const userIds = scopedUsers?.map((user) => user._id);
  const userFilter = userIds ? { userId: mongoose.trusted({ $in: userIds }) } : {};
  const [activeEmployees, aggregates] = await Promise.all([
    scopedUsers ? Promise.resolve(scopedUsers.length) : User.countDocuments({ isActive: true }),
    AttendanceLog.aggregate([
      { $match: { date, status: 'VALID', checkInTime: mongoose.trusted({ $ne: null }), ...userFilter } },
      {
        $group: {
          _id: null,
          checkedIn: { $sum: 1 },
          checkedOut: { $sum: { $cond: [{ $ne: ['$checkOutTime', null] }, 1, 0] } },
          late: { $sum: { $cond: ['$isLate', 1, 0] } },
        },
      },
    ]),
  ]);
  const totals = aggregates[0] || { checkedIn: 0, checkedOut: 0, late: 0 };

  return {
    date,
    activeEmployees,
    checkedIn: totals.checkedIn,
    checkedOut: totals.checkedOut,
    late: totals.late,
    withoutCheckInRecord: Math.max(0, activeEmployees - totals.checkedIn),
  };
});
