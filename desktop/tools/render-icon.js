// Disegna buildres/icon.png (1024 × 1024, sfondo trasparente) da buildres/icon.html con Electron.
// Uso: npx electron tools/render-icon.js
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1024, height: 1024, show: false, transparent: true, frame: false, useContentSize: true,
    webPreferences: { offscreen: true, zoomFactor: 1 } });
  await win.loadFile(path.join(__dirname, '..', 'buildres', 'icon.html'));
  await new Promise(r => setTimeout(r, 500));
  const img = await win.webContents.capturePage({ x: 0, y: 0, width: 1024, height: 1024 });
  fs.writeFileSync(path.join(__dirname, '..', 'buildres', 'icon.png'), img.resize({ width: 1024, height: 1024 }).toPNG());
  app.quit();
});
