import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const adminRoot = path.resolve(__dirname, 'admin-dashboard');

export default defineConfig({
  root: adminRoot,
  base: process.env.VITE_BASE_PATH || '/lexpunch/',
  publicDir: path.resolve(adminRoot, 'public'),
  plugins: [react()],
  css: {
    postcss: {
      plugins: [
        tailwindcss({
          darkMode: 'class',
          content: [
            path.resolve(adminRoot, 'index.html'),
            path.resolve(adminRoot, 'src/**/*.{ts,tsx}'),
          ],
          theme: {
            extend: {
              colors: {
                brand: {
                  primary: '#AB2CB3',
                  secondary: '#651A8A',
                  accent: '#D946EF',
                  dark: '#17151D',
                  light: '#F8F7FA',
                },
              },
              fontFamily: {
                heading: ['Poppins', 'sans-serif'],
                sans: ['Inter', 'sans-serif'],
              },
            },
          },
          plugins: [],
        }),
        autoprefixer(),
      ],
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8081',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: path.resolve(__dirname, 'dist/lexpunch'),
    emptyOutDir: true,
  },
});
