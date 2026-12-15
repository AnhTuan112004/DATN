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

// Server entrypoint with Multi-Key Pool support
const startServer = async () => {
  // Connect to MongoDB Atlas
  await connectDB();

  const app = createApp();
  const httpServer = http.createServer(app);

  // Setup Socket.io for real-time notifications with JWT & tenant isolation
  const io = initSocketServer(httpServer);

  // Make io accessible globally if needed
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
