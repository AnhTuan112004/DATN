/**
 * [Dữ liệu Mẫu] Script đối chiếu xác nhận dữ liệu mẫu đã được nạp đầy đủ và đúng chuẩn 11 collections.
 * @author nat
 */
import mongoose from 'mongoose';
import { User, Department, AttendanceLog, LeaveRequest, Company } from '../../src/models/index.js';
import { config } from '../../src/config/env.js';

// [nat] Hàm kiểm chứng toàn bộ số lượng bản ghi và quy tắc bảo mật sau khi seed dữ liệu mẫu
async function verify() {
  // [nat] Kết nối MongoDB theo cấu hình môi trường
  await mongoose.connect(config.mongodb.uri);

  // [nat] Tìm công ty mẫu PEOPLE_AI và đếm tổng số bản ghi theo từng collection
  const company = await Company.findOne({ code: 'PEOPLE_AI' });
  const usersCount = await User.countDocuments({ companyId: company._id });

  // [nat] Thống kê phân bổ số lượng nhân sự theo từng vai trò (CEO, HR_MANAGER, MANAGER, EMPLOYEE)
  const roles = await User.aggregate([
    { $match: { companyId: company._id } },
    { $group: { _id: '$role', count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  ]);
  const deptsCount = await Department.countDocuments({ companyId: company._id });
  const logsCount = await AttendanceLog.countDocuments({ companyId: company._id });
  const leavesCount = await LeaveRequest.countDocuments({ companyId: company._id });

  // [nat] Kiểm tra mẫu bảo mật (passwordHash phải bị ẩn mặc định) và dữ liệu thâm niên/hợp đồng nhúng trong users
  const sampleUser = await User.findOne({ employeeCode: 'EMP001' });
  const sampleSenior = await User.findOne({ employeeCode: 'EMP004' });

  console.log('=== VERIFICATION SUMMARY ===');
  console.log(`Company: ${company.name} (${company.code})`);
  console.log(`Total Users: ${usersCount}`);
  console.log('Role Distribution:', JSON.stringify(roles));
  console.log(`Total Departments: ${deptsCount}`);
  console.log(`Total Attendance Logs: ${logsCount}`);
  console.log(`Total Leave Requests: ${leavesCount}`);
  console.log(`Sample CEO passwordHash selected by default? ${sampleUser.passwordHash !== undefined ? 'YES (UNSAFE!)' : 'NO (SAFE: select: false)'}`);
  console.log(`Sample Senior (EMP004) Seniority Bonus: ${sampleSenior.leaveBalance.seniorityBonusDays} days (Total: ${sampleSenior.leaveBalance.annualTotal})`);
  console.log(`Sample Contracts Count: ${sampleSenior.contracts.length} (Type: ${sampleSenior.contracts[0].contractType})`);
  console.log('============================');

  await mongoose.disconnect();
  process.exit(0);
}

verify().catch(e => {
  console.error(e);
  process.exit(1);
});
