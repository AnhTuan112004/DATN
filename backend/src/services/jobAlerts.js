/**
 * [Tuyển dụng AI] Quản lý đăng ký nhận thông báo việc làm mới của ứng viên theo ngành nghề và khu vực.
 * @author nat
 */
import { createHash, randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Company } from '../models/Company.js';
import { config } from '../config/env.js';
import { EmailService } from './emailService.js';

const digest = value => createHash('sha256').update(value).digest('hex');
const secret = () => randomBytes(32).toString('hex');
const base = config.clientUrl.replace(/\/$/, '');
const fold = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd');
const subscription = z.object({
  email: z.string().trim().email().max(254).toLowerCase(),
  keyword: z.string().trim().min(2).max(80).regex(/^[^\r\n]+$/),
});

// [nat] Xử lý yêu cầu cảnh báo (requestAlert)
export async function requestAlert(req, res, next) {
  try {
    const input = subscription.safeParse(req.body);
    if (!input.success) return res.status(400).json({ error: 'Kiểm tra email và từ khóa (2–80 ký tự).' });
    const company = await Company.findOne().select('_id').lean();
    if (!company) return res.sendStatus(404);
    const token = secret();
    const hash = digest(token);
    const now = new Date();
    await Company.updateOne({ _id: company._id }, { $pull: { jobAlerts: { expires: { $lte: now } } } });
    const result = await Company.updateOne({ _id: company._id, 'jobAlerts.1999': mongoose.trusted({ $exists: false }) },
      { $push: { jobAlerts: { ...input.data, hash, expires: new Date(Date.now() + 900000) } } });
    if (!result.modifiedCount) return res.status(503).json({ error: 'Tạm hết chỗ đăng ký.' });
    const delivered = await EmailService.sendCareerAlert(input.data.email, 'Xác nhận thông báo việc làm',
      'Để nhận tin tuyển dụng theo từ khóa “' + input.data.keyword + '”, hãy mở liên kết và xác nhận trong 15 phút. Nếu bạn không yêu cầu, hãy bỏ qua email này.\n' + base + '/careers#confirm=' + token);
    if (!delivered) {
      await Company.updateOne({ _id: company._id }, { $pull: { jobAlerts: { hash } } });
      return res.status(503).json({ error: 'Chưa gửi được email xác nhận. Vui lòng thử lại sau.' });
    }
    res.json({ success: true });
  } catch (error) { next(error); }
}

// [nat] Xử lý manage cảnh báo (manageAlert)
export async function manageAlert(req, res, next) {
  try {
    const { action, token } = req.body || {};
    if (!['confirm', 'stop'].includes(action) || typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return res.sendStatus(400);
    const hash = digest(token);
    const company = await Company.findOne().select('+jobAlerts').lean();
    const pending = company?.jobAlerts?.find(item => item.hash === hash && item.expires > new Date());
    let result;
    if (company && action === 'stop') {
      result = await Company.updateOne({ _id: company._id }, { $pull: { jobAlerts: { stopHash: hash } } });
    } else if (pending) {
      // Chỉ thay thế đăng ký nhận tin việc làm cũ của hộp thư này sau khi đã xác minh hợp lệ.
      const stop = secret();
      const active = { email: pending.email, keyword: pending.keyword, stop, stopHash: digest(stop) };
      const previous = company.jobAlerts.filter(item => item.email === pending.email && item.stopHash);
      result = await Company.updateOne({ _id: company._id, 'jobAlerts.hash': hash, __v: company.__v },
        { $set: { 'jobAlerts.$': active }, $inc: { __v: 1 } });
      if (result.modifiedCount && previous.length) {
        await Company.updateOne({ _id: company._id }, { $pull: { jobAlerts: { stopHash: { $in: previous.map(item => item.stopHash) } } } });
      }
    }
    if (!result?.modifiedCount) return res.status(410).json({ error: 'Liên kết đã dùng hoặc hết hạn.' });
    res.json({ success: true });
  } catch (error) { next(error); }
}

// [nat] Gửi thông báo opening (notifyOpening)
export async function notifyOpening(job) {
  if (job.status !== 'OPEN') return;
  const company = await Company.findById(job.companyId).select('+jobAlerts').lean();
  const text = fold([job.title, ...(job.requirements?.skills || []), job.workDetails?.location].join(' '));
  for (const item of company?.jobAlerts || []) {
    if (!item.stop || !text.includes(fold(item.keyword))) continue;
    const ok = await EmailService.sendCareerAlert(item.email, 'Vị trí mới tại PeopleInsight',
      job.title + '\n' + base + '/careers/' + job._id + '\n\nHủy nhận tin\n' + base + '/careers#stop=' + item.stop);
    if (!ok) console.warn('Job alert delivery failed', job._id);
  }
}
