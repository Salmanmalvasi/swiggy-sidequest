import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  cacheDir: '/Volumes/SalluSSD/f4t/.cache/vite',
  server: {
    port: 5173,
    proxy: {
      '/api/mcp': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
    },
  },
});
