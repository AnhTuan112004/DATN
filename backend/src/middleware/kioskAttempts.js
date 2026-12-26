const attempts = new Map();
const keyFor = ({ companyId, deviceId }) => JSON.stringify([companyId, deviceId]);

export function checkKioskLock(req, res, next) {
  const key = keyFor(req.kiosk);
  const state = attempts.get(key);
  if (state?.until > Date.now()) {
    res.set('Retry-After', String(Math.ceil((state.until - Date.now()) / 1000)));
    return res.status(429).json({ success: false, code: 'KIOSK_LOCKED',
      message: 'Kiosk tạm khóa sau 5 lần xác thực thất bại. Vui lòng đợi một phút.' });
  }
  if (state?.until) attempts.delete(key);
  next();
}

export function recordFaceResult(kiosk, error) {
  const key = keyFor(kiosk);
  const state = attempts.get(key);
  if (state?.until > Date.now()) return;
  if (!error || error.code === 'ATTENDANCE_CONFLICT') {
    attempts.delete(key);
  } else if (['NO_MATCH_FOUND', 'AMBIGUOUS_MATCH', 'PAD_FAILED', 'LIVENESS_CONTINUITY_FAILED'].includes(error.code)) {
    const count = (state?.count ?? 0) + 1;
    attempts.set(key, { count, until: count >= 5 ? Date.now() + 60_000 : 0 });
  }
}
