/**
 * CONTROLLER PHÂN TÍCH NHÂN SỰ & DỰ BÁO NGUY CƠ THÔI VIỆC (ANALYTICS CONTROLLER)
 * Phân quyền: Chỉ CEO và HR_MANAGER được truy cập
 * @author nat
 */

import mongoose from 'mongoose';
import { getCompanyAttritionAnalysis, calculateAttritionRisk } from '../services/attritionPredictorService.js';
import { User, AttendanceLog, AuditLog } from '../models/index.js';

// [nat] Lấy dữ liệu attrition rủi ro nghỉ việc overview (getAttritionRiskOverview)
export const getAttritionRiskOverview = async (req, res, next) => {
  try {
    const { companyId, userId, role } = req.user;
    const { departmentId, summaryOnly } = req.query;

    const analysis = await getCompanyAttritionAnalysis({
      companyId,
      departmentId: departmentId || null,
    });

    // Ghi nhận AuditLog hành vi xem phân tích rủi ro nhân sự (bỏ qua khi đang chạy stress test)
    if (!req.headers['x-load-test']) {
      try {
        await AuditLog.create({
          companyId,
          userId,
          action: 'VIEW_ATTRITION_ANALYTICS',
          targetUserId: null,
          details: {
            role,
            departmentFilter: departmentId || 'ALL',
            totalEmployees: analysis.summary.totalEmployees,
            highRiskCount: analysis.summary.highRiskCount,
          },
        });
      } catch (auditErr) {
        console.warn('[AuditLog Warn] Không thể ghi log VIEW_ATTRITION_ANALYTICS:', auditErr.message);
      }
    }

    let riskHistory;
    if (summaryOnly !== 'true') {
      const now = new Date(Date.now() + 7 * 3600000);
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1, -7));
      const rows = await AuditLog.aggregate([
        { $match: {
          companyId: new mongoose.Types.ObjectId(companyId),
          action: 'VIEW_ATTRITION_ANALYTICS',
          'details.departmentFilter': departmentId || 'ALL',
          'details.totalEmployees': { $gt: 0 },
          'details.highRiskCount': { $gte: 0 },
          timestamp: { $gte: start, $lte: new Date() },
        } },
        { $sort: { timestamp: -1, _id: -1 } },
        { $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$timestamp', timezone: '+07:00' } },
          total: { $first: '$details.totalEmployees' },
          high: { $first: '$details.highRiskCount' },
        } },
      ]);
      riskHistory = Array.from({ length: 6 }, (_, i) => {
        const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth()-5+i, 1)).toISOString().slice(0,7);
        const row = rows.find(item => item._id === month);
        return { month, high: row?.high ?? null, total: row?.total ?? null };
      });
    }

    const data = summaryOnly === 'true'
      ? { summary: analysis.summary, disclaimer: analysis.disclaimer }
      : { ...analysis, riskHistory };

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
};

// [nat] Lấy dữ liệu nhân viên attrition rủi ro nghỉ việc (getEmployeeAttritionRisk)
export const getEmployeeAttritionRisk = async (req, res, next) => {
  try {
    const { companyId, userId: actorId, role } = req.user;
    const { targetUserId } = req.params;

    const targetUser = await User.findOne({
      _id: targetUserId,
      companyId,
    })
      .select('+salaryConfig')
      .populate('departmentId', 'name code')
      .lean();

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy thông tin nhân viên hoặc không có quyền truy cập.',
      });
    }

    // Lấy giờ OT trong 30 ngày qua
    const now = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(now.getDate() - 30);
    const fromDateStr = thirtyDaysAgo.toISOString().split('T')[0];
    const toDateStr = now.toISOString().split('T')[0];

    const logs = await AttendanceLog.find({
      companyId,
      userId: targetUserId,
      date: mongoose.trusted({ $gte: fromDateStr, $lte: toDateStr }),
      status: 'VALID',
    })
      .select('overtimeMinutes')
      .lean();

    const totalOtMinutes = logs.reduce((sum, l) => sum + (l.overtimeMinutes || 0), 0);
    const totalOtHours = totalOtMinutes / 60;
    const overTime = totalOtHours >= 4 ? 1 : 0;

    const joinDate = targetUser.contracts?.[0]?.signedDate || targetUser.hireDate || now;
    const yearsAtCompany = Math.max(0.1, parseFloat(((now - new Date(joinDate)) / (1000 * 60 * 60 * 24 * 365.25)).toFixed(1)));
    // Giữ cùng cách quy đổi với báo cáo tổng quan để không tạo điểm số khác nhau.
    const monthlyIncome = targetUser.salaryConfig?.baseSalary
      ? Math.min(20000, Math.max(1000, Math.round(targetUser.salaryConfig.baseSalary / 2500)))
      : 5000;
    const totalWorkingYears = targetUser.totalWorkingYears || yearsAtCompany;
    const numCompaniesWorked = targetUser.numCompaniesWorked || 1;
    // Ứng dụng chưa thu thập khoảng cách đi lại; dùng cùng giá trị mặc định của tổng quan.
    const distanceFromHome = 5;

    const prediction = calculateAttritionRisk({
      overTime,
      yearsAtCompany,
      totalWorkingYears,
      monthlyIncome,
      numCompaniesWorked,
      distanceFromHome,
    });

    // Ghi AuditLog
    try {
      await AuditLog.create({
        companyId,
        userId: actorId,
        action: 'VIEW_EMPLOYEE_ATTRITION_RISK',
        targetUserId,
        details: {
          role,
          riskLevel: prediction.riskLevel,
          probability: prediction.probability,
        },
      });
    } catch (auditErr) {
      console.warn('[AuditLog Warn] Không thể ghi log VIEW_EMPLOYEE_ATTRITION_RISK:', auditErr.message);
    }

    return res.status(200).json({
      success: true,
      data: {
        user: {
          id: targetUser._id,
          employeeCode: targetUser.employeeCode,
          fullName: targetUser.fullName,
          department: targetUser.departmentId ? targetUser.departmentId.name : 'Chưa phân bổ',
          role: targetUser.role,
        },
        features: {
          overTime,
          otHoursMonth: parseFloat(totalOtHours.toFixed(1)),
          yearsAtCompany,
          totalWorkingYears,
          monthlyIncome: targetUser.salaryConfig?.baseSalary || 15000000,
          numCompaniesWorked,
          distanceFromHome,
        },
        prediction,
        disclaimer: 'Mô hình thử nghiệm chưa được hiệu chỉnh cho doanh nghiệp này. Một số đầu vào đang dùng giá trị mặc định vì hồ sơ chưa lưu. Không dùng điểm số này làm căn cứ quyết định nhân sự.',
      },
    });
  } catch (err) {
    next(err);
  }
};
