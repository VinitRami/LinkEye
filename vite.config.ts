import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// The CSP LinkEye will ship with (see docs/THREAT-MODEL.md, Phase 1). The preview server sends it
// now so that any inline script or style, or any outside host, fails the end-to-end tests early.
const csp = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self'",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

export default defineConfig({
  build: {
    target: 'es2023',
    // A data: URI would break img-src and font-src 'self', so nothing is inlined.
    assetsInlineLimit: 0,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        about: resolve(import.meta.dirname, 'about/index.html'),
        privacy: resolve(import.meta.dirname, 'privacy/index.html'),
      },
    },
  },
  preview: {
    headers: { 'Content-Security-Policy': csp },
  },
});
