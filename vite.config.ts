import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Göreli taban yolu, sayfanın GitHub Pages alt klasöründe de çalışmasını sağlar.
export default defineConfig({ base: './', plugins: [react()] });
