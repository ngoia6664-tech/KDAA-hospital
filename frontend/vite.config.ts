// Cấu hình Vite: cổng 5201, chuyển tiếp API và Socket.IO sang backend.
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    // Chỉ lưu đệm tệp của bản build; không có runtimeCaching nên /api luôn đi thẳng ra mạng.
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'KDAA Hospital', short_name: 'KDAA', lang: 'vi',
        description: 'Tư vấn y tế và đặt lịch khám tại nhà',
        display: 'standalone', start_url: '/', theme_color: '#A13529', background_color: '#FFFAF2',
        icons: [
          { src: '/brand/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: '/brand/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: { navigateFallbackDenylist: [/^\/api/, /^\/socket\.io/] },
    }),
  ],
  // Bản build chạy ở cổng 5200, dùng lại proxy của server bên dưới.
  preview: { port: 5200, strictPort: true },
  server: {
    port: 5201,
    strictPort: true,
    proxy: {
      '/api': 'http://localhost:4001',
      '/socket.io': { target: 'http://localhost:4001', ws: true },
    },
  },
})
