import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/horizons-modern-egypt/',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'lucide-react'],
          'data-world': [
            './src/data/worldSections1.ts',
            './src/data/worldSections2.ts',
          ],
          'data-egypt': [
            './src/data/egyptSections1.ts',
            './src/data/egyptSections2.ts',
          ],
          'data-sports-docs': [
            './src/data/sportsAndDocs.ts',
            './src/data/interactiveData.ts',
          ],
        },
      },
    },
  },
});
