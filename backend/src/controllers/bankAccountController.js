import { ZodError } from 'zod';
import { getEmployeeBankAccount, updateEmployeeBankAccount } from '../services/bankAccountService.js';

const requestInfo = (req) => ({ ipAddress: req.ip || req.socket.remoteAddress, userAgent: req.headers['user-agent'] });

export async function updateEmployeeBankAccountHandler(req, res, next) {
  try {
    const data = await updateEmployeeBankAccount(
      req.params.id,
      req.user.companyId,
      req.body,
      req.user,
      requestInfo(req),
    );
    res.set('Cache-Control', 'no-store').json({ success: true, data, message: 'HR đã cập nhật thông tin tài khoản nhận lương.' });
  } catch (error) {
    if (error instanceof ZodError) return res.status(400).json({ success: false, error: 'Thông tin ngân hàng chưa hợp lệ', details: error.issues.map(({ path, message }) => ({ field: path.join('.'), message })) });
    next(error);
  }
}

export async function getEmployeeBankAccountHandler(req, res, next) {
  try {
    const data = await getEmployeeBankAccount(req.params.id, req.user.companyId, req.user, requestInfo(req));
    res.set('Cache-Control', 'no-store').json({ success: true, data });
  } catch (error) { next(error); }
}
