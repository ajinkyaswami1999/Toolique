import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Only pin core React runtime into vendor-react; let Vite/Rolldown
          // split lazy-loaded heavy libraries (jspdf, framer-motion, mathjs, etc.)
          // into async chunks so they never get pulled into the initial entry preload.
          if (
            /[\\/]node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/.test(id)
          ) {
            return 'vendor-react';
          }
          if (/[\\/]node_modules[\\/]lucide-react[\\/]/.test(id)) {
            return 'vendor-icons';
          }
        },
      },
    },
    chunkSizeWarningLimit: 800,
  },
});
