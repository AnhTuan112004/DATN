/**
 * [Script Kiểm tra] Công cụ dòng lệnh kiểm tra trạng thái hoạt động và hạn mức của toàn bộ Gemini API keys trong bể chứa.
 * @author nat
 */
import { GoogleGenAI } from '@google/genai';
import { config } from '../src/config/env.js';

// [nat] Gom toàn bộ Gemini API keys từ cấu hình (pool, key chính, key dự phòng) và lọc bỏ giá trị rỗng
const rawKeys = [
  ...config.gemini.apiKeys,
  config.gemini.primaryKey,
  config.gemini.fallbackKey,
].filter(Boolean);

// [nat] Loại bỏ các key bị trùng lặp
const uniqueKeys = Array.from(new Set(rawKeys));

console.log(`\n🔍 Đang kiểm tra sức khỏe ${uniqueKeys.length} API Keys trong hệ thống...\n`);

// [nat] Lần lượt gửi yêu cầu "ping" tới từng key để kiểm tra model chính (3.5-flash) và model dự phòng (3.1-flash-lite)
const testKeys = async () => {
  for (let i = 0; i < uniqueKeys.length; i++) {
    const key = uniqueKeys[i];
    // [nat] Ẩn phần giữa của khóa API khi in ra màn hình để đảm bảo an toàn
    const maskedKey = `${key.slice(0, 8)}...${key.slice(-4)}`;
    const ai = new GoogleGenAI({ apiKey: key });

    // [nat] Bước 1: Thử gọi model chính gemini-3.5-flash
    try {
      const res = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: [{ role: 'user', parts: [{ text: 'ping' }] }],
      });
      console.log(`✅ Key #${i + 1} (${maskedKey}): SỐNG TỐT (gemini-3.5-flash phản hồi bình thường)`);
    } catch (err35) {
      // [nat] Phân loại lỗi từ Google: 503 (quá tải tạm thời) hay 429 (hết hạn mức quota)
      const is503 = err35.message?.includes('503') || err35.message?.includes('high demand') || err35.message?.includes('UNAVAILABLE');
      const is429 = err35.message?.includes('429') || err35.message?.includes('RESOURCE_EXHAUSTED') || err35.message?.includes('quota');

      // [nat] Bước 2: Thử gọi model dự phòng gemini-3.1-flash-lite nếu model chính lỗi
      try {
        await ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: [{ role: 'user', parts: [{ text: 'ping' }] }],
        });
        if (is503) {
          console.log(`⚠️ Key #${i + 1} (${maskedKey}): KHÔNG HẾT QUOTA (Chỉ là gemini-3.5-flash đang nghẽn 503 từ Google, nhưng gemini-3.1-flash-lite HOẠT ĐỘNG 100%)`);
        } else if (is429) {
          console.log(`⚠️ Key #${i + 1} (${maskedKey}): gemini-3.5-flash hết quota lượt/phút, nhưng gemini-3.1-flash-lite VẪN CHẠY TỐT`);
        } else {
          console.log(`⚠️ Key #${i + 1} (${maskedKey}): gemini-3.5-flash lỗi (${err35.message?.slice(0, 50)}), fallback gemini-3.1-flash-lite VẪN CHẠY`);
        }
      } catch (err31) {
        const is429Lite = err31.message?.includes('429') || err31.message?.includes('RESOURCE_EXHAUSTED') || err31.message?.includes('quota');
        if (is429Lite) {
          console.log(`❌ Key #${i + 1} (${maskedKey}): ĐÃ HẾT QUOTA (Cả 3.5 và 3.1 đều báo 429)`);
        } else {
          console.log(`❌ Key #${i + 1} (${maskedKey}): LỖI KHÁC (${err31.message?.slice(0, 80)})`);
        }
      }
    }
  }
  console.log(`\nHoàn tất kiểm tra!\n`);
  process.exit(0);
};

testKeys();
