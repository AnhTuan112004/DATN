/** Kiểm tra cấu hình gửi thư mà không gửi email thật. */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

import { EmailService } from '../src/services/emailService.js';

async function main() {
  const result = await EmailService.verifyTransport();
  if (!result.ok) {
    console.log(`Cấu hình gửi thư chưa sẵn sàng (${result.reason}); không gửi email.`);
  } else if (result.provider === 'resend') {
    console.log('Đã có RESEND_API_KEY và EMAIL_FROM; chưa xác thực API key/tên miền và không gửi email.');
  } else {
    console.log('SMTP kết nối và xác thực thành công; không gửi email.');
  }
  if (!result.ok) process.exitCode = 1;
}

main().catch(console.error);
