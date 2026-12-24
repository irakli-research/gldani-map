import { defineConfig } from 'vite';
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 900, assetsInlineLimit: 0, cssMinify: false /* the minifier folds font-stretch into an invalid font shorthand */ } });
