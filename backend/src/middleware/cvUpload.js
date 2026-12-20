/**
 * [Tải tệp & Bảo mật] Cấu hình Multer nhận tệp CV ứng viên (PDF/DOC/DOCX tối đa 10MB) khi nộp hồ sơ công khai.
 * @author nat
 */
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const uploadDir = path.join(process.cwd(), 'uploads', 'cvs');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// CV nộp hồ sơ được ghi vào uploads/cvs trên ổ đĩa của máy chạy backend.
// Đây là lưu trữ cục bộ; khi triển khai nhiều instance/đĩa tạm, cần cấu hình kho file bền vững.
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const cleanName = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e6);
    cb(null, `${cleanName}-${uniqueSuffix}${ext}`);
  },
});

// Bộ lọc định dạng file: chỉ nhận PDF, DOC, DOCX, TXT
const fileFilter = (req, file, cb) => {
  const allowedExts = ['.pdf', '.docx', '.doc', '.txt'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedExts.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Chỉ chấp nhận tệp CV định dạng .pdf, .docx hoặc .txt!'), false);
  }
};

export const cvUpload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // Giới hạn 10MB
  },
  fileFilter,
});
