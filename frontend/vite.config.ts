import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
  resolve: {
    alias: [
      { find: '@', replacement: path.resolve(__dirname, 'src') },
      { find: '@/components', replacement: path.resolve(__dirname, 'src', 'components') },
      { find: '@/utils', replacement: path.resolve(__dirname, 'src', 'utils') },
      { find: '@/types', replacement: path.resolve(__dirname, 'src', 'types') },
      { find: '@/pages', replacement: path.resolve(__dirname, 'src', 'pages') },
    ],
  },
})