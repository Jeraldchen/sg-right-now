import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // host: true lets your phone open it over Wi-Fi at http://<your-PC-IP>:5173.
  // Note: the "Me" (location) button won't work there, because browsers only
  // allow geolocation on HTTPS or localhost.
  server: { port: 5173, host: true },
});
