import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// CI sets VITE_BASE to '/<repo>/' for GitHub Pages; locally it is '/'.
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react()],
  test: { environment: 'node' },
});
