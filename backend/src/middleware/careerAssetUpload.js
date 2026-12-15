/**
 * [Tải tệp & Bảo mật] Cấu hình Multer tải ảnh doanh nghiệp cho Careers CMS có kiểm tra magic bytes chống giả mạo tệp.
 * @author nat
 */
import multer from 'multer';

const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const signatures = {
  'image/jpeg': (buffer) => buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff,
  'image/png': (buffer) => buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (buffer) => buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP',
};

const parser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_SIZE, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!ALLOWED_TYPES.has(file.mimetype)) {
      const error = new Error('Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP.');
      error.statusCode = 400;
      return callback(error, false);
    }
    callback(null, true);
  },
}).single('file');

// [nat] Xử lý trang tuyển dụng tài nguyên upload (careerAssetUpload)
export const careerAssetUpload = (req, res, next) => {
  parser(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === 'LIMIT_FILE_SIZE';
      return res.status(tooLarge ? 413 : 400).json({ success: false, error: tooLarge ? 'Ảnh vượt quá giới hạn 8MB.' : `Không tải được ảnh: ${error.message}` });
    }
    if (error) return res.status(error.statusCode || 400).json({ success: false, error: error.message });
    if (req.file && !signatures[req.file.mimetype]?.(req.file.buffer)) {
      return res.status(400).json({ success: false, error: 'Nội dung tệp không khớp với định dạng ảnh đã khai báo.' });
    }
    next();
  });
};
