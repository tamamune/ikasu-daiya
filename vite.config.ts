import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 3000,
    proxy: {
      '/api-odpt': {
        target: 'https://api-public.odpt.org',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api-odpt/, '')
      }
    }
  }
});
