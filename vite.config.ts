import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icon.svg', 'sw-push.js'],
      manifest: {
        name: 'PadPay: Split Rent & Bills',
        short_name: 'PadPay',
        description: 'Flatmate expense splitter, meal tracker, and UPI settlement.',
        theme_color: '#F6F5F0',
        background_color: '#F6F5F0',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          {
            src: '/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        importScripts: ['/sw-push.js'],
        cleanupOutdatedCaches: true,
        navigateFallbackDenylist: [/^\/privacy\.html$/, /^\/terms\.html$/, /^\/google.*\.html$/],
      },
    }),
  ],
  server: {
    port: 5175,
    host: true,
  },
});
