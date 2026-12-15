/**
 * [Cơ sở dữ liệu (11 Collections)] Collection 10/11 (policyChunks - P1): các đoạn văn bản nội quy lao động phục vụ tìm kiếm ngữ cảnh RAG.
 * @author nat
 */
import mongoose from 'mongoose';

const { Schema } = mongoose;

// Schema lưu các đoạn nội quy lao động của công ty để Chatbot AI tra cứu theo ngữ nghĩa (RAG)
const PolicyChunkSchema = new Schema({
  companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true }, // Mã công ty
  title: { type: String, required: true },                                                 // Tiêu đề điều khoản / mục nội quy
  content: { type: String, required: true },                                               // Nội dung chi tiết quy định
  category: { type: String, default: 'INTERNAL_POLICY' },                                  // Phân loại: NỘI QUY LAO ĐỘNG, CHẾ ĐỘ PHÉP, AN TOÀN
  embedding: {
    type: [Number],                                                                        // Vector 768 chiều từ Gemini Text Embedding (nếu dùng tìm kiếm vector)
    default: [],
  },
  sourceDocument: { type: String, default: '' },                                           // Tên tài liệu nguồn
}, { timestamps: true });

export const PolicyChunk = mongoose.model('PolicyChunk', PolicyChunkSchema);
