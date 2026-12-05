import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  test: { environment: 'jsdom', include: ['tests/*.dom.test.jsx'], fileParallelism: false,
    env: { VITE_SUPABASE_URL: 'http://127.0.0.1:54321', VITE_SUPABASE_PUBLISHABLE_KEY: 'local-ui-test-public-key', VITE_API_URL: 'http://127.0.0.1:5050' },
  },
});
