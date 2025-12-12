import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/admin': 'http://localhost:4000',
      '/appointments': 'http://localhost:4000',
      '/api': 'http://localhost:4000'
    }
  }
});
