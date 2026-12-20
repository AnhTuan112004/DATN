/**
 * [Hệ thống cốt lõi] Điểm khởi chạy ứng dụng React 18 và nạp stylesheet toàn cục.
 * @author nat
 */
import React from 'react';
import ReactDOM from 'react-dom/client';
import axios from 'axios';
import App from './App';
import './index.css';

// Áp dụng URL API cho cả các lời gọi Axios trực tiếp ở trang công khai, không dùng client đã xác thực.
axios.defaults.timeout = 30000;

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js', { scope: '/' })
      .catch((error: unknown) => console.warn('Không thể đăng ký chế độ ngoại tuyến:', error));
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
