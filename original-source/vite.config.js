import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  oxc: { jsx: { runtime: 'automatic' } },
  define: { 'import.meta.env.VITE_PAGES_MODE': JSON.stringify(mode === 'pages' ? '1' : '0') },
  build: { license: true, assetsDir: mode === 'pages' ? '' : 'assets' },
}));
