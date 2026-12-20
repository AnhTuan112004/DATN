import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    // [nat] Quét trước toàn bộ trang (kể cả trang React.lazy) và pre-bundle thư viện ngay khi khởi động để Vite không tối ưu lại React giữa chừng gây lỗi null useState
    entries: ['index.html', 'src/main.tsx', 'src/App.tsx', 'src/pages/**/*.tsx'],
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      'react-router-dom',
      'axios',
      'lucide-react',
      'recharts',
      'socket.io-client',
      'marked',
      'dompurify',
      'xlsx',
      'qrcode',
      'lottie-web',
      'three',
      '@simplewebauthn/browser',
    ],
  },
  resolve: {
    conditions: ['onnxruntime-web-use-extern-wasm'],
    dedupe: ['react', 'react-dom', 'react-router', 'react-router-dom'],
    alias: {
      '@vladmandic/face-api': path.resolve(__dirname, '../node_modules/@vladmandic/face-api/dist/face-api.esm-nobundle.js'),
      '@': path.resolve(__dirname, './src'),
    },
  },
  css: {
    postcss: {
      plugins: [
        tailwindcss(),
        autoprefixer(),
      ],
    },
  },
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('@tensorflow/')) {
            const name = id.split('@tensorflow/')[1].split('/')[0];
            return 'vendor-' + name;
          }
          if (id.includes('@vladmandic/face-api')) {
            return 'vendor-faceapi';
          }
          if (id.includes('recharts') || id.includes('d3-') || id.includes('victory-vendor')) {
            return 'vendor-charts';
          }
          if (id.includes('xlsx')) {
            return 'vendor-xlsx';
          }
          if (id.includes('marked') || id.includes('dompurify')) {
            return 'vendor-markdown';
          }
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/react-router-dom/')
          ) {
            return 'vendor-react';
          }
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    allowedHosts: true,
    proxy: {
      '/sitemap.xml': 'http://127.0.0.1:5000',
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
    },
  },
});
