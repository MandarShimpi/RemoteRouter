/** @type {import('vite').ViteConfig} */
export default {
  base: '/',
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        assetFileNames: 'assets/[name].[ext]',
        chunkFileNames: 'assets/[name].chunk.[js]',
        entryFileName: 'assets/[name].[ext]',
      },
    },
  },
  plugins: [],
  server: {
    open: true,
  },
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  css: {
    postcss: true,
  },
}