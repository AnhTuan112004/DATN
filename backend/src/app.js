/**
 * [Khởi tạo Ứng dụng] Cấu hình Express, middleware, API routes, phục vụ tệp và bộ xử lý lỗi toàn cục.
 * @author nat
 */
import { RecruitmentService } from './services/recruitmentService.js';
/**
 * [Hệ thống cốt lõi] Cấu hình ứng dụng Express: Helmet, CORS, Cookie Parser, Rate Limiter, định tuyến toàn bộ API và bộ xử lý lỗi toàn cục.
 */
import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { config } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import departmentRoutes from './routes/departmentRoutes.js';
import userRoutes from './routes/userRoutes.js';
import companyRoutes from './routes/companyRoutes.js';
import jobRoutes from './routes/jobRoutes.js';
import kioskRoutes from './routes/kioskRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import leaveRequestRoutes from './routes/leaveRequestRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import payrollRoutes from './routes/payrollRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import recruitmentRoutes from './routes/recruitmentRoutes.js';
import policyRoutes from './routes/policyRoutes.js';

import { generalLimiter } from './middleware/rateLimiter.js';

// [nat] Tạo mới app (createApp)
export const createApp = () => {
  const app = express();

  // Bật Trust Proxy để nhận diện đúng IP qua X-Forwarded-For trên Vercel/Render
  app.set('trust proxy', true);

  // Security Middlewares & Dynamic CORS
  const allowedOrigins = [
    config.clientUrl,
    `https://${config.apexDomain}`,
    `https://app.${config.apexDomain}`,
    'http://localhost:5173',
  ].filter(Boolean);

  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));
  app.use(cors({
    origin: (origin, callback) => {
      // Cho phép yêu cầu không có origin (ứng dụng di động, curl, máy chủ gọi nhau),
      // hoặc origin nằm trong danh sách cho phép và các bản xem trước trên Vercel.
      if (!origin || allowedOrigins.includes(origin) || /\.vercel\.app$/.test(origin)) {
        return callback(null, true);
      }
      // Hiện tại nhánh này vẫn cho phép mọi origin. Helmet/CORS ở đây không phải allowlist chặn origin.
      // Nếu cần giới hạn origin, thay fallback bằng callback(new Error(...)).
      return callback(null, true);
    },
    credentials: true,
  }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(cookieParser());

  // CV chứa dữ liệu ứng viên; chỉ được tải qua các route có xác thực hồ sơ.
  app.use('/uploads/cvs', (req, res) => res.status(404).json({ success: false, error: 'Tài liệu yêu cầu liên kết truy cập được cấp quyền.' }));

  // Tệp tài liệu khác giữ nguyên luồng phục vụ hiện có.
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  // Endpoint kiểm tra sức khỏe hệ thống (dùng cho cron-job.org giữ server hoạt động)
  app.get(['/sitemap.xml', '/api/sitemap.xml'], async (_req, res, next) => {
    try {
      const jobs = await RecruitmentService.getPublicJobPostings();
      const paths = ['/careers', '/newsroom', ...jobs.map(job => {
        const slug = job.title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd')
          .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
        return '/careers/' + (slug || 'vi-tri') + '-' + job._id;
      })];
      const origin = new URL(config.clientUrl).origin;
      res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?>' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        paths.map(path => '<url><loc>' + origin + path + '</loc></url>').join('') + '</urlset>');
    } catch (error) { next(error); }
  });

  app.get(['/health', '/api/health'], (req, res) => {
    res.status(200).json({
      status: 'OK',
      version: '6.1.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  // Áp dụng Rate Limit bảo vệ API (100 req/phút)
  app.use('/api', generalLimiter);

  // Base API router
  app.get('/api', (req, res) => {
    res.json({
      message: 'PeopleInsight AI API (v6.1 FINAL FREEZE) is active',
      docs: '/api/docs',
    });
  });

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/departments', departmentRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/companies', companyRoutes);
  app.use('/api/jobs', jobRoutes);
  app.use('/api/kiosk', kioskRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/leave-requests', leaveRequestRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/payrolls', payrollRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/recruitment', recruitmentRoutes);
  app.use('/api/policies', policyRoutes);

  // Bộ xử lý lỗi tập trung toàn cục
  app.use((err, req, res, next) => {
    console.error(`[Global Error] ${err.message}`, err.stack);
    const statusCode = err.statusCode || err.status || 500;

    let clientMessage = err.message || 'Internal Server Error';
    if (err.name === 'CastError') {
      clientMessage = `Lỗi định dạng dữ liệu (${err.path || 'trường không hợp lệ'}): ${err.message}`;
    }

    res.status(statusCode).json({
      success: false,
      error: clientMessage,
      message: clientMessage,
      ...(err.fallbackTo1To1 ? { fallbackTo1To1: true } : {}),
      ...(config.env === 'development' ? { stack: err.stack } : {}),
    });
  });

  return app;
};
