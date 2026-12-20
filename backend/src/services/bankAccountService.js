import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { User } from '../models/User.js';
import { AuditLog } from '../models/AuditLog.js';
import { AUDIT_ACTIONS } from '../config/constants.js';

// Quản lý tài khoản nhận lương: mã hóa dữ liệu nhạy cảm trước khi lưu và ghi nhật ký khi xem/sửa.
const hasPermission = (actor, permission) =>
  [actor?.role, ...(actor?.roleAssignments || []).filter((grant) => grant.active !== false && (!grant.expiresAt || new Date(grant.expiresAt).getTime() > Date.now())).map((grant) => grant.role)]
    .some((role) => permission === 'BANK_ACCOUNT_READ'
      ? ['CEO', 'HR_MANAGER', 'PAYROLL_SPECIALIST'].includes(role)
      : ['HR_MANAGER', 'PAYROLL_SPECIALIST'].includes(role));

const bankAccountInput = z.object({
  bankName: z.string().trim().min(2).max(80),
  accountHolderName: z.string().trim().min(2).max(120),
  accountNumber: z.string().trim().regex(/^\d{6,20}$/, 'Số tài khoản phải gồm 6–20 chữ số'),
}).strict();

function encryptionKey() {
  const dedicatedKey = process.env.BANK_ACCOUNT_ENCRYPTION_KEY || '';
  if (dedicatedKey) {
    const key = Buffer.from(dedicatedKey, 'base64');
    if (key.length !== 32) {
      throw Object.assign(new Error('Khóa mã hóa tài khoản ngân hàng phải là 32 byte dạng Base64.'), { statusCode: 503 });
    }
    return key;
  }
  const refreshSecret = process.env.JWT_REFRESH_SECRET || '';
  if (refreshSecret.length < 32) {
    throw Object.assign(new Error('Thông tin nhận lương chưa khả dụng vì hệ thống chưa có khóa mã hóa an toàn.'), { statusCode: 503 });
  }
  return createHmac('sha256', refreshSecret).update('peopleinsight:bank-account:v1').digest();
}

function aad(companyId, userId, field) {
  return Buffer.from(`peopleinsight:bank:v1:${companyId}:${userId}:${field}`);
}

function encrypt(value, associatedData) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  cipher.setAAD(associatedData);
  const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString('base64');
}

function decrypt(value, associatedData) {
  const payload = Buffer.from(value, 'base64');
  if (payload.length < 29) throw new Error('Dữ liệu tài khoản ngân hàng không hợp lệ.');
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), payload.subarray(0, 12));
  decipher.setAAD(associatedData);
  decipher.setAuthTag(payload.subarray(12, 28));
  return Buffer.concat([decipher.update(payload.subarray(28)), decipher.final()]).toString('utf8');
}

async function loadBankAccount(userId, companyId) {
  const user = await User.findOne({ _id: userId, companyId }).select('_id companyId +bankAccount');
  if (!user) throw Object.assign(new Error('Không tìm thấy nhân viên trong công ty.'), { statusCode: 404 });
  return user;
}

function toResponse(user) {
  const account = user.bankAccount;
  if (!account?.accountNumberCipher) return { exists: false, bankName: '', accountHolderName: '', accountNumber: '', last4: '', updatedAt: null };
  return {
    exists: true,
    bankName: account.bankName,
    accountHolderName: decrypt(account.accountHolderCipher, aad(user.companyId, user._id, 'holder')),
    accountNumber: decrypt(account.accountNumberCipher, aad(user.companyId, user._id, 'number')),
    last4: account.last4,
    updatedAt: account.updatedAt,
  };
}

export async function updateEmployeeBankAccount(userId, companyId, input, actor, requestInfo = {}) {
  if (!hasPermission(actor, 'BANK_ACCOUNT_UPDATE')) throw Object.assign(new Error('Bạn không có quyền cập nhật tài khoản nhận lương.'), { statusCode: 403 });
  const parsed = bankAccountInput.parse(input);
  const user = await loadBankAccount(userId, companyId);
  const last4 = parsed.accountNumber.slice(-4);
  const bankAccount = {
    bankName: parsed.bankName,
    accountNumberCipher: encrypt(parsed.accountNumber, aad(companyId, userId, 'number')),
    accountHolderCipher: encrypt(parsed.accountHolderName, aad(companyId, userId, 'holder')),
    last4,
    updatedAt: new Date(),
  };
  await User.updateOne({ _id: userId, companyId }, { $set: { bankAccount } }, { runValidators: true });
  await AuditLog.create({
    companyId,
    userId: actor?.userId || actor?.id || userId,
    targetUserId: userId,
    action: AUDIT_ACTIONS.UPDATE_BANK_ACCOUNT,
    ipAddress: requestInfo.ipAddress || null,
    userAgent: requestInfo.userAgent || null,
    details: { bankName: parsed.bankName, accountLast4: last4, updatedByRole: actor?.role || null },
  });
  return { exists: true, bankName: parsed.bankName, accountHolderName: parsed.accountHolderName, accountNumber: parsed.accountNumber, last4, updatedAt: bankAccount.updatedAt };
}

export async function getEmployeeBankAccount(userId, companyId, actor, requestInfo = {}) {
  if (!hasPermission(actor, 'BANK_ACCOUNT_READ')) throw Object.assign(new Error('Bạn không có quyền xem tài khoản nhận lương.'), { statusCode: 403 });
  const user = await loadBankAccount(userId, companyId);
  const data = toResponse(user);
  if (data.exists) {
    await AuditLog.create({
      companyId,
      userId: actor?.userId || actor?.id,
      targetUserId: userId,
      action: AUDIT_ACTIONS.VIEW_BANK_ACCOUNT,
      ipAddress: requestInfo.ipAddress || null,
      userAgent: requestInfo.userAgent || null,
      details: { accountLast4: data.last4 },
    });
  }
  return data;
}
