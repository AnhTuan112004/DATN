/** Kiểm tra kết nối và xác thực SMTP mà không gửi email. */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

import { EmailService } from '../src/services/emailService.js';

async function main() {
  const result = await EmailService.verifyTransport();
  console.log(result.ok ? 'SMTP kết nối và xác thực thành công; không gửi email.' : `SMTP chưa sẵn sàng (${result.reason}); không gửi email.`);
  if (!result.ok) process.exitCode = 1;
}

main().catch(console.error);
