/**
 * [Xác thực & Bảo mật] Tuyến API xác thực không mật khẩu bằng Passkey/WebAuthn và phê duyệt đăng nhập thiết bị.
 * @author nat
 */
import { Router } from 'express';
import mongoose from 'mongoose';
import { randomBytes, randomInt } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse } from '@simplewebauthn/server';
import { config } from '../config/env.js';
import { User } from '../models/User.js';
import { authenticate } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimiter.js';
import { issueSession } from '../services/authService.js';
import { getCookieOptions, REFRESH_COOKIE_NAME } from '../controllers/authController.js';
import { tenantStore } from '../plugins/tenantPlugin.js';

const router = Router();
const { origin, hostname: rpID } = new URL(config.clientUrl);
const random = () => randomBytes(32).toString('hex');
// Yêu cầu tạm thời chỉ lưu cục bộ trên tiến trình API hiện tại; không bao giờ đưa mã bí mật máy tính vào mã QR.
const pending = new Map();
function begin(data) {
  for (const [id, item] of pending) if (item.until <= Date.now()) pending.delete(id);
  if (pending.size >= 2000) throw Object.assign(new Error('Vui lòng thử lại sau.'), { statusCode: 503 });
  const id = random();
  pending.set(id, { ...data, until: Date.now() + 120000 });
  return id;
}
function get(id, kind) {
  const item = pending.get(id);
  return item?.kind === kind && item.until > Date.now() ? item : null;
}
const deny = res => res.status(403).json({ error: 'Yêu cầu không hợp lệ hoặc đã hết hạn.' });
const route = handler => (req, res, next) => handler(req, res).catch(next);
const limited = createRateLimiter({ windowMs: 60000, max: 15, keyGenerator: req => req.ip });
const guard = createRateLimiter({ windowMs: 900000, max: 5, keyGenerator: req => req.user.id });
const verify = { expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true };

async function finish(req, res, user, deviceId) {
  const data = await issueSession(user, { deviceId, userAgent: req.get('user-agent'), ip: req.ip });
  res.cookie(REFRESH_COOKIE_NAME, data.refreshToken, getCookieOptions());
  return res.json({ success: true, data: { accessToken: data.accessToken, user: data.user } });
}

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (!req.is('application/json') || (req.get('origin') && req.get('origin') !== origin)) return deny(res);
  next();
});

// [nat] API POST /register
router.post('/register', authenticate, guard, route(async (req, res) => {
  const user = await User.findById(req.user.id).select('+passwordHash +passkeys');
  if (!user?.isActive || typeof req.body.password !== 'string' || !await bcrypt.compare(req.body.password, user.passwordHash)) return deny(res);
  if (req.body.remove === true) {
    await User.updateOne({ _id: user._id }, { $set: { passkeys: [] } });
    return res.json({ success: true });
  }
  const options = await generateRegistrationOptions({
    rpName: 'PeopleInsight AI', rpID, userName: user.email, userID: Buffer.from(String(user._id)),
    authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    excludeCredentials: (user.passkeys || []).map(key => ({ id: key.credential })),
  });
  const id = begin({ kind: 'register', uid: req.user.id, passwordHash: user.passwordHash, challenge: options.challenge });
  res.json({ id, options });
}));

// [nat] API POST /register/verify
router.post('/register/verify', authenticate, limited, route(async (req, res) => {
  const item = get(req.body.id, 'register');
  if (!item || item.uid !== req.user.id) return deny(res);
  pending.delete(req.body.id);
  const result = await verifyRegistrationResponse({ ...verify, response: req.body.response, expectedChallenge: item.challenge }).catch(() => null);
  if (!result?.verified || !result.registrationInfo) return deny(res);
  const { id, publicKey, counter } = result.registrationInfo.credential;
  const change = await User.updateOne({ _id: item.uid, isActive: true, passwordHash: item.passwordHash, 'passkeys.credential': mongoose.trusted({ $ne: id }), 'passkeys.9': mongoose.trusted({ $exists: false }) },
    { $push: { passkeys: { credential: id, key: Buffer.from(publicKey).toString('base64'), counter } } });
  return change.modifiedCount ? res.json({ success: true }) : deny(res);
}));

// [nat] API POST /passkey
router.post('/passkey', limited, route(async (req, res) => {
  const options = await generateAuthenticationOptions({ rpID, userVerification: 'required' });
  res.json({ id: begin({ kind: 'passkey', challenge: options.challenge }), options });
}));

// [nat] API POST /passkey/verify
router.post('/passkey/verify', limited, route(async (req, res) => {
  const item = get(req.body.id, 'passkey');
  const credential = req.body.response?.id;
  if (!item || typeof credential !== 'string' || !credential) return deny(res);
  pending.delete(req.body.id);
  const user = await User.findOne({ 'passkeys.credential': credential, isActive: true }).select('+passkeys').setOptions({ skipTenant: true });
  const key = user?.passkeys?.find(entry => entry.credential === credential);
  if (!key) return deny(res);
  const result = await verifyAuthenticationResponse({
    ...verify, expectedChallenge: item.challenge, response: req.body.response,
    credential: { id: credential, publicKey: new Uint8Array(Buffer.from(key.key, 'base64')), counter: key.counter },
  }).catch(() => null);
  if (!result?.verified) return deny(res);
  return tenantStore.run({ companyId: user.companyId }, async () => {
    const change = await User.updateOne({ _id: user._id, isActive: true, passkeys: mongoose.trusted({ $elemMatch: { credential, counter: key.counter } }) },
      { $set: { 'passkeys.$.counter': result.authenticationInfo.newCounter } });
    return change.matchedCount ? finish(req, res, user, 'passkey') : deny(res);
  });
}));

// [nat] API POST /qr
router.post('/qr', limited, route(async (req, res) => {
  const email = req.body.email;
  if (typeof email !== 'string' || !email.includes('@') || email.length > 254) return res.status(400).json({ error: 'Nhập email trước khi tạo QR.' });
  const secret = random();
  const code = String(randomInt(100000, 1000000));
  const id = begin({ kind: 'qr', secret, code, email: email.trim().toLowerCase() });
  res.json({ id, secret, code, url: origin + '/approve-login#' + id });
}));

// [nat] API POST /qr/approve
router.post('/qr/approve', authenticate, guard, route(async (req, res) => {
  const item = get(req.body.id, 'qr');
  if (!item || item.uid || req.body.code !== item.code) return deny(res);
  const user = await User.findOne({ _id: req.user.id, isActive: true, email: item.email });
  if (!user) return deny(res);
  item.uid = String(user._id);
  item.companyId = user.companyId;
  res.json({ success: true });
}));

// [nat] API POST /qr/poll
router.post('/qr/poll', route(async (req, res) => {
  const item = get(req.body.id, 'qr');
  if (!item || item.secret !== req.body.secret) return deny(res);
  if (!item.uid) return res.json({ pending: true });
  pending.delete(req.body.id);
  return tenantStore.run({ companyId: item.companyId }, async () => {
    const user = await User.findOne({ _id: item.uid, email: item.email, isActive: true });
    return user ? finish(req, res, user, 'qr') : deny(res);
  });
}));
export default router;
