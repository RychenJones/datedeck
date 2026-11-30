import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    root: '..',
    include: [
      ...configDefaults.include.map((pattern) => `frontend/${pattern}`),
      'backend/seed/**/*.test.js',
      'backend/pb_hooks/**/*.test.js',
    ],
    environment: 'jsdom',
    setupFiles: './frontend/src/test/setup.js',
  },
});
