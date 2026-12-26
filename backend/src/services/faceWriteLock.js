import { randomUUID } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import mongoose from 'mongoose';
import { Company } from '../models/Company.js';

// Hai tài khoản khác nhau có thể khớp cùng một mặt. Đồng bộ theo công ty
// trên MongoDB để cả các tiến trình API khác cũng phải đợi đến khi ghi xong.
export async function withFaceWriteLock(companyId, work) {
  const owner = randomUUID();
  const busy = () => Object.assign(new Error('Đang xử lý đăng ký FaceID khác. Vui lòng thử lại.'), {
    statusCode: 409, code: 'FACE_WRITE_BUSY',
  });
  for (let attempt = 0; attempt < 40; attempt++) {
    const until = new Date(Date.now() + 120_000);
    const result = await Company.updateOne({
      _id: companyId,
      $or: [{ faceWriteLease: null }, { 'faceWriteLease.until': mongoose.trusted({ $lte: new Date() }) }],
    }, { $set: { faceWriteLease: { owner, until } } }, { timestamps: false });
    if (result.matchedCount) {
      try {
        return await work(() => {
          if (Date.now() >= until.getTime() - 10_000) throw busy();
        });
      } finally {
        await Company.updateOne({ _id: companyId, 'faceWriteLease.owner': owner },
          { $unset: { faceWriteLease: 1 } }, { timestamps: false });
      }
    }
    await wait(50);
  }
  throw busy();
}
