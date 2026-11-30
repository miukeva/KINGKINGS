import { defineConfig } from 'vite';

export default defineConfig({
  server: { port: 5173, strictPort: false },
  build: {
    target: 'es2022',
    // Pecah bundel agar unduhan awal lebih kecil dan bisa di-cache terpisah.
    sourcemap: false,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          // Simulasi murni tidak berubah sering — pisahkan dari renderer/UI.
          sim: ['./src/sim/simulation.ts', './src/sim/world.ts'],
          render: ['./src/render/renderer.ts'],
        },
      },
    },
  },
});
