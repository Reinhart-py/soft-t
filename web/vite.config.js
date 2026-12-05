import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The API + socket server runs on :4000. We proxy /api and /socket.io so the
// browser talks to one origin (keeps the session cookie simple in dev).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:4000', changeOrigin: true },
      '/socket.io': { target: 'http://localhost:4000', ws: true, changeOrigin: true },
    },
  },
});
