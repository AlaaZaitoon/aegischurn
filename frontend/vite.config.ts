import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const proxyConfig = {
    '/api': {
      target: env.VITE_API_TARGET || 'http://127.0.0.1:8000',
      changeOrigin: true,
    },
  };

  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: '127.0.0.1',
      port: 5173,
      proxy: proxyConfig,
    },
    preview: {
      host: '127.0.0.1',
      port: 4173,
      proxy: proxyConfig,
    },
    build: {
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('three') || id.includes('@react-three') || id.includes('postprocessing')) {
              return 'three-engine';
            }
            if (id.includes('gsap') || id.includes('framer-motion') || id.includes('lenis') || id.includes('cobe')) {
              return 'motion-vendor';
            }
          },
        },
      },
    },
  };
});
