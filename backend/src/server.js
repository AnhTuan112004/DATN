/**
 * [Hệ thống cốt lõi] Điểm khởi chạy máy chủ Express + Socket.io, kết nối MongoDB và kích hoạt lịch trình Cron Job.
 * @author nat
 */
import http from 'http';
import { once } from 'node:events';
import { initSocketServer } from './socket.js';
import { createApp } from './app.js';
import { config } from './config/env.js';
import { connectDB } from './config/db.js';
import { initCronJobs } from './jobs/cronScheduler.js';

// Điểm khởi chạy máy chủ Backend hỗ trợ bể chứa luân phiên nhiều Gemini API key
const startServer = async () => {
  // Kết nối tới cơ sở dữ liệu MongoDB
  await connectDB();

  const app = createApp();
  const httpServer = http.createServer(app);

  // Khởi tạo Socket.io phát thông báo thời gian thực có xác thực JWT và cách ly theo công ty
  const io = initSocketServer(httpServer);

  // Lưu đối tượng io vào app để các dịch vụ khác có thể truy cập khi cần
  app.set('io', io);

  httpServer.listen(config.port);
  await once(httpServer, 'listening');
  initCronJobs();
  console.log(`🚀 PeopleInsight AI Backend running on port ${config.port} (${config.env})`);
  console.log(`🔗 Health check available at: http://localhost:${config.port}/health`);
};

startServer().catch((err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Cổng ${config.port} đang được sử dụng. Kiểm tra http://localhost:${config.port}/health hoặc dừng phiên cũ bằng Ctrl+C.`);
  } else {
    console.error('Fatal Server Startup Error:', err);
  }
  process.exit(1);
});
