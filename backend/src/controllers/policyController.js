/**
 * [Chatbot HR AI & RAG] Xử lý API tải lên, liệt kê và xóa tài liệu nội quy trong Kho Tri thức AI (RAG).
 * @author nat
 */
import { PolicyService } from '../services/policyService.js';
import { CvParserService } from '../services/cvParserService.js';

// [nat] Tìm kiếm chính sách nội quy (searchPolicies)
export const searchPolicies = async (req, res, next) => {
  try {
    const { q, category } = req.query;
    // Tự động seed mẫu nếu trống
    if (req.user?.companyId) {
      await PolicyService.seedDefaultPoliciesIfEmpty(req.user.companyId);
    }
    const policies = await PolicyService.searchPolicies(q, category);
    res.status(200).json({ success: true, data: policies });
  } catch (error) {
    next(error);
  }
};

// [nat] Tạo mới chính sách nội quy (createPolicy)
export const createPolicy = async (req, res, next) => {
  try {
    const policy = await PolicyService.createPolicy(req.body);
    res.status(201).json({ success: true, data: policy });
  } catch (error) {
    next(error);
  }
};

// Nạp tài liệu nội quy từ file PDF / DOCX / TXT vào kho tri thức RAG
export const uploadPolicyFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Vui lòng chọn tệp tài liệu (.pdf, .docx, .txt)' });
    }
    const parsed = await CvParserService.parseCvBuffer(req.file.buffer, req.file.originalname);
    const content = parsed.text?.trim();
    if (!content) {
      return res.status(400).json({ success: false, error: 'Không trích xuất được nội dung văn bản từ tệp tải lên' });
    }

    const title = (req.body.title || req.file.originalname.replace(/\.[^/.]+$/, '')).trim();
    const category = (req.body.category || 'INTERNAL_POLICY').trim();
    const policy = await PolicyService.createPolicy({
      title,
      content: content.slice(0, 8000),
      category,
      sourceDocument: req.file.originalname,
    });

    res.status(201).json({ success: true, message: 'Đã nạp tài liệu vào kho tri thức AI thành công', data: policy });
  } catch (error) {
    next(error);
  }
};

// [nat] Cập nhật chính sách nội quy (updatePolicy)
export const updatePolicy = async (req, res, next) => {
  try {
    const updated = await PolicyService.updatePolicy(req.params.id, req.body);
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

// [nat] Xóa chính sách nội quy (deletePolicy)
export const deletePolicy = async (req, res, next) => {
  try {
    const result = await PolicyService.deletePolicy(req.params.id);
    res.status(200).json({ success: true, message: 'Đã xóa tài liệu khỏi kho tri thức', data: result });
  } catch (error) {
    next(error);
  }
};
