/**
 * [Cơ sở dữ liệu (11 Collections)] Collection 4/11 (departments): cơ cấu cây phòng ban 2 cấp gắn với trưởng phòng (managerId).
 * @author nat
 */
import mongoose from 'mongoose';
import { tenantPlugin } from '../plugins/tenantPlugin.js';

const { Schema } = mongoose;

// Schema cơ cấu phòng ban tối đa 2 cấp (Khối cấp 1 -> Phòng ban cấp 2)
const DepartmentSchema = new Schema({
  companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true, immutable: true }, // Mã công ty (bất biến)
  name: { type: String, required: true, trim: true },                                                       // Tên phòng ban / khối
  code: { type: String, required: true, trim: true, uppercase: true },                                      // Mã viết tắt phòng ban (VD: IT, HR)
  parentDepartmentId: { type: Schema.Types.ObjectId, ref: 'Department', default: null },                    // Phòng ban cha (null nếu là Khối cấp 1)
  managerId: { type: Schema.Types.ObjectId, ref: 'User', default: null },                                   // Trưởng bộ phận phụ trách
  description: { type: String, default: '' },                                                               // Mô tả chức năng phòng ban
}, { timestamps: true });

// Đảm bảo mã phòng ban là duy nhất trong phạm vi mỗi công ty
DepartmentSchema.index({ companyId: 1, code: 1 }, { unique: true });

// Áp dụng plugin cách ly dữ liệu theo từng công ty (Multi-tenant Fail-Closed)
DepartmentSchema.plugin(tenantPlugin);

export const Department = mongoose.model('Department', DepartmentSchema);
