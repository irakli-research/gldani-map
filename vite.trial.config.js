// Build of the engine trial alone (branch webgpu-trial): npx vite build -c vite.trial.config.js, then copy the seven data files it reads into dist-trial/data
import { defineConfig } from 'vite';
export default defineConfig({ base: './', publicDir: false, build: { target: 'es2022', outDir: 'dist-trial', rollupOptions: { input: 'trial.html' }, chunkSizeWarningLimit: 2000, assetsInlineLimit: 0, cssMinify: false } });
