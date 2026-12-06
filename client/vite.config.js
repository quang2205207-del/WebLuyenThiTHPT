import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/WebLuyenThiTHPT/',
  server: {
    watch: {
      ignored: ['**/public/bangkhuang.mp3'],
    },
  },
});
