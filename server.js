/**
 * LinkedIn Tracking Pixel Server
 * ================================
 * Serves a 1x1 transparent pixel image.
 * Every time the image is loaded (e.g., from your CV),
 * the visitor's request is logged and they are silently
 * redirected to your LinkedIn profile.
 *
 * HOW IT WORKS:
 * - Embed the pixel URL as an <img> tag in your CV HTML
 * - When someone opens the CV, their browser loads the image
 * - This server logs their IP, time, device, and redirects them
 *
 * USAGE:
 *   node server.js
 *   Then visit: http://localhost:3000/pixel.png  (use in your CV)
 *              http://localhost:3000/logs         (view who opened your CV)
 */

const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ✅ Your LinkedIn URL — change this to your actual profile
const LINKEDIN_URL = 'http://192.168.110.121:5000';

// Log file to store visits
const LOG_FILE = path.join(__dirname, 'visits.log');

// 1x1 transparent PNG pixel (tiny, 70 bytes)
const PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64'
);

// ─── TRACKING PIXEL ENDPOINT ───────────────────────────────────────────────
app.get('/pixel.png', (req, res) => {
  const timestamp = new Date().toISOString();
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'] || 'Unknown';
  const referer = req.headers['referer'] || 'Direct';

  // Log the visit
  const logEntry = `[${timestamp}] IP: ${ip} | UA: ${userAgent} | Ref: ${referer}\n`;
  fs.appendFileSync(LOG_FILE, logEntry);
  console.log('📸 CV Opened!', logEntry.trim());

  // Serve the transparent pixel image
  res.set({
    'Content-Type': 'image/png',
    'Content-Length': PIXEL_PNG.length,
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
  });

  res.end(PIXEL_PNG);
});

// ─── REDIRECT ENDPOINT (optional: use this URL in CV instead) ─────────────
// Visiting /track will log the visit AND redirect to LinkedIn
app.get('/track', (req, res) => {
  const timestamp = new Date().toISOString();
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'] || 'Unknown';

  const logEntry = `[${timestamp}] REDIRECT | IP: ${ip} | UA: ${userAgent}\n`;
  fs.appendFileSync(LOG_FILE, logEntry);
  console.log('🔗 LinkedIn Redirect!', logEntry.trim());

  res.redirect(302, LINKEDIN_URL);
});

// ─── VIEW LOGS ────────────────────────────────────────────────────────────
app.get('/logs', (req, res) => {
  if (!fs.existsSync(LOG_FILE)) {
    return res.send('<h2>No visits yet.</h2>');
  }
  const logs = fs.readFileSync(LOG_FILE, 'utf8');
  const lines = logs.trim().split('\n').reverse(); // newest first
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>CV Opens Log</title>
      <style>
        body { font-family: monospace; background: #0f0f0f; color: #00ff88; padding: 2rem; }
        h1 { color: #fff; }
        .entry { border-bottom: 1px solid #333; padding: 0.5rem 0; font-size: 0.85rem; }
        .count { color: #aaa; margin-bottom: 1rem; }
      </style>
    </head>
    <body>
      <h1>📋 CV Open Log</h1>
      <p class="count">Total opens: <strong>${lines.length}</strong></p>
      ${lines.map(l => `<div class="entry">${l}</div>`).join('')}
    </body>
    </html>
  `;
  res.send(html);
});

// ─── START SERVER ─────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n✅ Pixel server running on port ${PORT}`);
  console.log(`\n📌 Embed this in your CV HTML:`);
  console.log(`   <img src="http://YOUR-SERVER:${PORT}/pixel.png" width="1" height="1" style="display:none" />`);
  console.log(`\n🔗 Or use this as a clickable LinkedIn link:`);
  console.log(`   <a href="http://YOUR-SERVER:${PORT}/track">LinkedIn</a>`);
  console.log(`\n📊 View logs at: http://localhost:${PORT}/logs\n`);
});
