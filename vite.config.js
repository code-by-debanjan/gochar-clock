import { defineConfig } from 'vite';

// base './' makes the build work from any GitHub Pages path (https://user.github.io/repo/).
export default defineConfig({
  base: './',
  build: { outDir: 'dist', sourcemap: true },
});
