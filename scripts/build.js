'use strict';

/**
 * Build step for Vercel deployments.
 *
 * Vercel detects the root `server.js` as the deployment's server entrypoint
 * (it handles every request: /api/v1/* JSON routes plus static fallbacks).
 * The static frontend is copied into `public/` so the CDN serves it directly
 * and only unmatched paths (the JSON API) reach the serverless function.
 */

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'public');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

fs.copyFileSync(path.join(root, 'index.html'), path.join(outDir, 'index.html'));
fs.cpSync(path.join(root, 'CryptoVault_AI'), path.join(outDir, 'CryptoVault_AI'), { recursive: true });
fs.cpSync(path.join(root, 'presentation'), path.join(outDir, 'presentation'), { recursive: true });

fs.writeFileSync(
  path.join(outDir, '404.html'),
  '<!doctype html><html lang="en"><meta charset="utf-8">' +
  '<title>404 - Not found</title>' +
  '<body style="font-family:system-ui,sans-serif;background:#0d1117;color:#e6edf3;' +
  'display:grid;place-items:center;min-height:100vh;margin:0">' +
  '<main style="text-align:center"><h1 style="font-size:3rem;margin:0">404</h1>' +
  '<p style="opacity:.7">This page does not exist. <a href="/" style="color:#58a6ff">Go home</a></p></main>',
  'utf8',
);

console.log('Static assets copied to public/ (index.html, CryptoVault_AI/, presentation/, 404.html)');
