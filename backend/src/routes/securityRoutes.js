/**
 * [Xác thực & Bảo mật] Tuyến API quản lý bảo mật tài khoản: xác thực 2 bước (2FA), thiết bị nhận thông báo đẩy và phiên đăng nhập.
 * @author nat
 */
import webpush from 'web-push';
import mongoose from 'mongoose';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { TOTP, Secret } from 'otpauth';
import { User } from '../models/User.js';
import { AuditLog } from '../models/AuditLog.js';
import { AUDIT_ACTIONS } from '../config/constants.js';
import { authenticate } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimiter.js';
import { recoveryCodes, digest, acceptFactor, seal, validStep } from '../services/factor.js';

const security = Router();
const attempts = createRateLimiter({ windowMs: 900000, max: 8, keyGenerator: req => req.user.id });
const setup = new Map();
const route = fn => (req, res, next) => fn(req, res).catch(next);
const denied = res => res.status(403).json({ error: 'Kiểm tra mật khẩu và dùng mã Authenticator mới.' });
security.use(authenticate, (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

security.get('/', route(async (req, res) => {
  const user = await User.findById(req.user.id).select('_id +factor +refreshTokens');
  if (!user) return denied(res);
  const sessions = (user.refreshTokens || []).filter(row => !row.rotatedAt && row.expiresAt > new Date())
    .map(row => ({ id: row.family, current: row.family === req.user.sessionId || row.token === req.cookies?.refreshToken,
      at: row.createdAt, device: row.deviceId, browser: row.userAgent }));
  const history = await AuditLog.find({ userId: user._id, action: AUDIT_ACTIONS.LOGIN })
    .select('timestamp userAgent ipAddress').sort({ timestamp: -1 }).limit(8).lean();
  const pushKey = process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT ? process.env.VAPID_PUBLIC_KEY : null;
  const subscribed = user.refreshTokens.some(row => row.family === req.user.sessionId && !row.rotatedAt && row.pushDevice?.endpoint);
  res.json({ pushKey, subscribed, sessions, history, remaining: user.factor?.recovery?.length || 0, enabled: !!user.factor?.cipher });
}));

security.delete('/sessions/:id', route(async (req, res) => {
  if (req.params.id === req.user.sessionId) return res.status(400).json({ error: 'Dùng Đăng xuất cho thiết bị này.' });
  const result = await User.updateOne({ _id: req.user.id }, { $pull: { refreshTokens: { family: req.params.id } } });
  return res.json({ success: !!result.modifiedCount });
}));

security.post('/push/test', createRateLimiter({windowMs:60000,max:3,keyGenerator:req=>req.user.id}), route(async(req,res)=>{
  const user = await User.findById(req.user.id).select('_id +refreshTokens').lean();
  const current = user?.refreshTokens.find(s=>s.family===req.user.sessionId && !s.rotatedAt && s.expiresAt>new Date());
  if(!current?.pushDevice?.endpoint) return res.sendStatus(409);
  const {VAPID_PUBLIC_KEY:publicKey,VAPID_PRIVATE_KEY:privateKey,VAPID_SUBJECT:subject}=process.env;
  if(!publicKey||!privateKey||!subject) return res.sendStatus(503);
  try {
    await webpush.sendNotification(current.pushDevice,'test',{TTL:60,timeout:5000,vapidDetails:{publicKey,privateKey,subject}});
    return res.sendStatus(204);
  } catch(error) {
    if([404,410].includes(error.statusCode)){
      await User.updateOne({_id:req.user.id,refreshTokens:mongoose.trusted({$elemMatch:{family:req.user.sessionId,rotatedAt:null,'pushDevice.endpoint':current.pushDevice.endpoint}})},
        {$unset:{'refreshTokens.$.pushDevice':1}});
      return res.sendStatus(410);
    }
    return res.sendStatus(502);
  }
}));

security.put('/push', route(async (req, res) => {
  const device = req.body?.device;
  if (!req.user.sessionId) return denied(res);
  if (device !== null) {
    let url;
    try { url = new URL(device.endpoint); } catch { return res.sendStatus(400); }
    const hosts = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/;
    if (!process.env.VAPID_PRIVATE_KEY || url.protocol !== 'https:' || !hosts.test(url.hostname) ||
      url.port || url.username || url.password || url.href.length > 2048 ||
      !/^[a-zA-Z0-9_-]{22}$/.test(device.keys?.auth) || !/^[a-zA-Z0-9_-]{87}$/.test(device.keys?.p256dh)) return res.sendStatus(400);
  }
  const result = await User.updateOne({ _id: req.user.id, refreshTokens: mongoose.trusted({ $elemMatch: {
    family: req.user.sessionId, rotatedAt: null } }) }, device === null
      ? { $unset: { 'refreshTokens.$.pushDevice': 1 } }
      : { $set: { 'refreshTokens.$.pushDevice': { endpoint: device.endpoint, keys: { auth: device.keys.auth, p256dh: device.keys.p256dh } } } });
  res.sendStatus(result.matchedCount ? 204 : 409);
}));

security.post('/factor', attempts, route(async (req, res) => {
  const { action, password, code } = req.body || {};
  const user = await User.findById(req.user.id).select('+factor +passwordHash');
  if (!user?.isActive || typeof password !== 'string' || !await bcrypt.compare(password, user.passwordHash)) return denied(res);
  if (action === 'remove' && user.factor?.cipher) {
    if (!await acceptFactor(user, code)) return denied(res);
    await User.updateOne({ _id: user._id, 'factor.cipher': user.factor.cipher }, { $unset: { factor: 1 } });
    return res.json({ success: true });
  }
  if (user.factor?.cipher) return denied(res);
  if (!req.user.sessionId) return denied(res);
  if (action === 'start') {
    for (const [id, value] of setup) if (Date.now() > value.expires) setup.delete(id);
    const otp = new TOTP({ issuer: 'PeopleInsight AI', label: user.email, secret: new Secret({ size: 20 }) });
    setup.set(String(user._id), { secret: otp.secret.base32, expires: Date.now() + 300000, session: req.user.sessionId });
    return res.json({ uri: otp.toString() });
  }
  const pending = setup.get(String(user._id));
  if (action !== 'enable' || !pending || pending.expires < Date.now() || pending.session !== req.user.sessionId) return denied(res);
  const step = validStep(pending.secret, code);
  if (step == null) return denied(res);
  const codes = recoveryCodes();
  const change = await User.updateOne({ _id: user._id, 'factor.cipher': mongoose.trusted({ $exists: false }), passwordHash: user.passwordHash },
    { $set: { factor: { cipher: seal(pending.secret, user._id), step, recovery: codes.map(digest) } },
      $pull: { refreshTokens: { family: { $ne: req.user.sessionId } } } });
  setup.delete(String(user._id));
  return change.modifiedCount ? res.json({ success: true, codes }) : denied(res);
}));

export default security;
