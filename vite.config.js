import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // `vercel dev` serves the API; this lets plain `vite` forward /api calls to it if needed.
    proxy: { '/api': 'http://localhost:3000' },
  },
  test: {
    environment: 'node',
    include: ['api/**/*.test.js', 'src/**/*.test.js', 'scrapers/**/*.test.js'],
  },
});
