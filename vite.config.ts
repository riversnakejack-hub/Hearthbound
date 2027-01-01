import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'esnext',
    rollupOptions: {
      output: {
        manualChunks: {
          pixi: ['pixi.js', 'pixi-filters'],
          vendor: ['react', 'react-dom', 'zod'],
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
});
