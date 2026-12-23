import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  // GitHub Pages 项目站点部署在 /MindFlow/ 子路径下；本地/服务端保持根路径
  base: mode === 'github' ? '/MindFlow/' : '/',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
}));
