import { defineConfig } from 'vite';
import uni from '@dcloudio/vite-plugin-uni';

export default defineConfig({
  plugins: [uni()],
  server: {
    // 绑 0.0.0.0 而非 127.0.0.1：否则只有本机能访问，手机用局域网 IP 打不开。
    host: '0.0.0.0',
    port: 5174,
    // 开发态接口代理：H5 的 BASE_URL 取页面 origin（127.0.0.1:5174），
    // 由这里把 /api、/uploads 转发到后端 3000，避免跨域与写死端口。
    proxy: {
      '/api': { target: 'http://127.0.0.1:3000', changeOrigin: true },
      '/uploads': { target: 'http://127.0.0.1:3000', changeOrigin: true },
    },
  },
});
