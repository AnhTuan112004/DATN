/**
 * [Xác thực & Bảo mật] Dịch vụ kiểm tra và ghi nhận các bước xác thực bảo mật nhiều lớp cho tài khoản.
 * @author nat
 */
import { createHash, createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { TOTP } from 'otpauth';
import { User } from '../models/User.js';

function key() {
  const material = process.env.TOTP_ENCRYPTION_KEY || process.env.JWT_REFRESH_SECRET;
  if (!material) throw Object.assign(new Error('Chưa cấu hình khóa mã hóa Authenticator.'), { statusCode: 503 });
  return createHmac('sha256', material).update('peopleinsight:factor:v1').digest();
}
// [nat] Xử lý seal (seal)
export function seal(secret, userId) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  cipher.setAAD(Buffer.from(String(userId)));
  const body = Buffer.concat([cipher.update(secret), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64');
}
function decrypt(value, userId) {
  const buffer = Buffer.from(value, 'base64');
  const cipher = createDecipheriv('aes-256-gcm', key(), buffer.subarray(0, 12));
  cipher.setAAD(Buffer.from(String(userId)));
  cipher.setAuthTag(buffer.subarray(12, 28));
  return Buffer.concat([cipher.update(buffer.subarray(28)), cipher.final()]).toString();
}
// [nat] Xử lý valid step (validStep)
export function validStep(secret, code) {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return null;
  const clock = new TOTP({ secret, digits: 6, period: 30 });
  const timestamp = Date.now();
  const delta = clock.validate({ token: code, window: 1, timestamp });
  return delta == null ? null : clock.counter({ timestamp }) + delta;
}
// [nat] Xử lý digest (digest)
export const digest = code => createHash('sha256').update(code).digest('hex');
// [nat] Xử lý recovery codes (recoveryCodes)
export const recoveryCodes = () => Array.from({ length: 8 }, () => randomBytes(10).toString('hex'));
// [nat] Xử lý accept xác thực đa yếu tố (acceptFactor)
export async function acceptFactor(user, code) {
  if (!user.factor?.cipher) return true;
  if (typeof code === 'string' && /^[a-f0-9]{20}$/.test(code)) {
    const hash = digest(code);
    const used = await User.updateOne({ _id: user._id, 'factor.cipher': user.factor.cipher, 'factor.recovery': hash },
      { $pull: { 'factor.recovery': hash } });
    return used.modifiedCount === 1;
  }
  const step = validStep(decrypt(user.factor.cipher, user._id), code);
  if (step == null) return false;
  const result = await User.updateOne({ _id: user._id, 'factor.cipher': user.factor.cipher, 'factor.step': mongoose.trusted({ $lt: step }) },
    { $set: { 'factor.step': step } });
  return result.modifiedCount === 1;
}
