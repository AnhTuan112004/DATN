/**
 * [Script Kiểm tra] Công cụ dòng lệnh kiểm tra dữ liệu vector khuôn mặt (FaceTemplate) đã mã hóa trong cơ sở dữ liệu.
 * @author nat
 */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// [nat] Nạp biến môi trường từ tệp backend/.env
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

import { connectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { getFaceStatus } from '../src/services/faceEnrollmentService.js';
import { tenantStore } from '../src/plugins/tenantPlugin.js';

// [nat] Hàm chính: kết nối DB, tìm nhân viên EMP001 và kiểm tra trạng thái mẫu khuôn mặt
async function main() {
  // [nat] Kết nối tới MongoDB
  await connectDB();

  // [nat] Tìm nhân viên EMP001 (bỏ qua lọc tenant vì script chạy ngoài luồng JWT)
  const user = await User.findOne({ employeeCode: 'EMP001' }, null, { skipTenant: true }).lean();
  console.log('Testing EMP001 user:', user?._id, 'companyId:', user?.companyId, 'isActive:', user?.isActive, 'status:', user?.status);

  if (!user) {
    console.log('No user EMP001 found');
    process.exit(0);
  }

  try {
    // [nat] Khởi tạo ngữ cảnh Multi-tenant theo companyId của nhân viên rồi tra cứu trạng thái FaceID
    const res = await tenantStore.run({ companyId: user.companyId }, async () => {
      return getFaceStatus(user.companyId, user._id);
    });
    console.log('SUCCESS! Face status:', res);
  } catch (err) {
    console.error('ERROR in getFaceStatus:', err);
  }

  process.exit(0);
}

main().catch(console.error);
