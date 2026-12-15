/**
 * [Tải tệp & Bảo mật] Cấu hình Multer lưu tạm trong RAM để trích xuất thông tin CV (Smart Fill) không ghi xuống ổ đĩa.
 * @author nat
 */
import multer from 'multer';
import path from 'node:path';

const MAX_CV_SIZE = 10 * 1024 * 1024;
const parser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_CV_SIZE, files: 1 },
  fileFilter: (req, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!['.pdf', '.docx'].includes(ext)) return callback(new Error('Smart Fill hiện hỗ trợ PDF và DOCX.'), false);
    callback(null, true);
  },
}).single('cvFile');

const isValidSignature = (file) => {
  if (file.mimetype === 'application/pdf' && path.extname(file.originalname).toLowerCase() === '.pdf') {
    return file.buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (path.extname(file.originalname).toLowerCase() === '.docx') {
    return file.buffer.length > 4 && file.buffer[0] === 0x50 && file.buffer[1] === 0x4b;
  }
  return false;
};

// [nat] Xử lý cv smart fill upload (cvSmartFillUpload)
export const cvSmartFillUpload = (req, res, next) => {
  parser(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === 'LIMIT_FILE_SIZE';
      return res.status(tooLarge ? 413 : 400).json({ success: false, error: tooLarge ? 'CV vượt quá giới hạn 10 MB.' : 'Không tải được CV.' });
    }
    if (error) return res.status(error.statusCode || 400).json({ success: false, error: error.message });
    if (!req.file) return res.status(400).json({ success: false, error: 'Hãy chọn tệp CV PDF hoặc DOCX.' });
    if (!isValidSignature(req.file)) return res.status(400).json({ success: false, error: 'Nội dung tệp không khớp định dạng PDF hoặc DOCX.' });
    next();
  });
};
