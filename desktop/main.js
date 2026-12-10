// Card Studio — app desktop (Electron).
// - Contenuti nella cartella dei dati dell'app (userData/content): Card Conjurer scaricato al primo avvio dal suo
//   repository pubblico (commit fissato nel pacchetto Studio) più lo strato di Studio copiato sopra.
// - Server locale su una porta fissa (127.0.0.1:47317): l'indirizzo non cambia mai, così le carte salvate
//   (IndexedDB, localStorage) restano tra un avvio e l'altro.
// - Aggiornamenti: se config.json ha "updateRepo" ("utente/repository"), a ogni avvio guarda l'ultima release su
//   GitHub; un asset "studio-pack-<versione>.tar.gz" più nuovo viene scaricato e applicato.
const { app, BrowserWindow, Menu, shell, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');
const zlib = require('zlib');
const tar = require('tar');

// Solo per le prove: CARDSTUDIO_DATA=<cartella> usa un'altra cartella dei dati (come un primo avvio).
if (process.env.CARDSTUDIO_DATA) app.setPath('userData', process.env.CARDSTUDIO_DATA);
const PORT = 47317;
const DATA = app.getPath('userData');
const CONTENT = path.join(DATA, 'content');
const STATE = path.join(DATA, 'state.json');
const BUNDLED_PACK = app.isPackaged ? path.join(process.resourcesPath, 'studio-pack') : path.join(__dirname, 'build', 'studio-pack');
const CONFIG = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8')); } catch (e) { return {}; } })();
// Parti di Card Conjurer che a Studio non servono: si scaricano ma non vengono salvate.
// data/: immagini del vecchio sito (l'editor non le usa); img/frames/fab: cornici di Flesh and Blood, nascoste in Studio.
const SKIP_CC = [/^gallery\//, /^data\//, /^img\/frames\/fab\//, /^launcher/, /^\.github\//, /^tutorial\//, /^askurza\//, /^Dockerfile$/, /^Makefile$/, /^\.env$/];
const skipCC = rel => SKIP_CC.some(re => re.test(rel) || re.test(rel + '/'));

const readState = () => { try { return JSON.parse(fs.readFileSync(STATE, 'utf8')); } catch (e) { return {}; } };
const writeState = s => fs.writeFileSync(STATE, JSON.stringify(s, null, 1));
const readManifest = dir => JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
const newer = (a, b) => { const p = v => String(v || '0').split('.').map(Number); const x = p(a), y = p(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };

// ---------- Server locale ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.gif': 'image/gif',
  '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon' };
function startServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.join(CONTENT, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
      if (!file.startsWith(CONTENT)) { res.writeHead(403); res.end(); return; }
      fs.stat(file, (err, st) => {
        if (!err && st.isDirectory()) { res.writeHead(301, { Location: p + '/' }); res.end(); return; }
        if (err) { res.writeHead(404); res.end('Not found'); return; }
        let type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
        // Le immagini del pacchetto Studio sono WebP anche se si chiamano .png: tipo dal contenuto.
        if (type === 'image/png' && st.size > 12) {
          const head = Buffer.alloc(12), fd = fs.openSync(file, 'r');
          try { fs.readSync(fd, head, 0, 12, 0); } finally { fs.closeSync(fd); }
          if (head.toString('ascii', 0, 4) === 'RIFF' && head.toString('ascii', 8, 12) === 'WEBP') type = 'image/webp';
        }
        res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Cache-Control': 'no-cache' });
        fs.createReadStream(file).pipe(res);
      });
    });
    server.on('error', reject);
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

// ---------- Download ----------
function get(url, headers = {}) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'CardStudio', ...headers } }, res => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode)) { res.resume(); resolve(get(new URL(res.headers.location, url).toString(), headers)); return; }
      if (res.statusCode !== 200) { res.resume(); reject(new Error('HTTP ' + res.statusCode)); return; }
      resolve(res);
    }).on('error', reject);
  });
}
// Card Conjurer: archivio .tar.gz del commit fissato, scompattato mentre arriva (nessun file temporaneo).
async function downloadCardConjurer(repo, commit, progress) {
  const tmp = CONTENT + '.download';
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  const res = await get(`https://codeload.github.com/${repo}/tar.gz/${commit}`);
  let bytes = 0, last = 0;
  res.on('data', d => { bytes += d.length; const now = Date.now(); if (now - last > 250) { last = now; progress(bytes); } });
  await new Promise((resolve, reject) => {
    const x = tar.x({ cwd: tmp, strip: 1, filter: p => { const rel = p.split('/').slice(1).join('/'); return !skipCC(rel); } });
    res.on('error', reject);
    x.on('error', reject);
    x.on('finish', resolve);
    res.pipe(x);
  });
  progress(bytes);
  fs.rmSync(CONTENT, { recursive: true, force: true });
  fs.renameSync(tmp, CONTENT);
}
async function copyLocalCardConjurer(src, progress) {
  const tmp = CONTENT + '.download';
  fs.rmSync(tmp, { recursive: true, force: true });
  let bytes = 0;
  await fs.promises.cp(src, tmp, { recursive: true, filter: (from) => {
    const rel = path.relative(src, from).split(path.sep).join('/');
    if (rel === '') return true;
    if (/^(\.git|desktop|node_modules|studio)(\/|$)/.test(rel) || skipCC(rel)) return false;
    try { const st = fs.statSync(from); if (st.isFile()) { bytes += st.size; progress(bytes); } } catch (e) { /* ignora */ }
    return true;
  } });
  fs.rmSync(CONTENT, { recursive: true, force: true });
  fs.renameSync(tmp, CONTENT);
}
// Strato di Studio: i file del pacchetto copiati sopra Card Conjurer.
function applyPack(dir) {
  const m = readManifest(dir);
  for (const f of m.files) {
    const dest = path.join(CONTENT, f);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(dir, 'files', f), dest);
  }
  buildIndex(m);
  const s = readState(); s.studio = m.version; s.packDir = dir; s.built = m.built; writeState(s);
  return m;
}
// studio/index.html: come studio/build.sh, dall'HTML di Card Conjurer (intestazione, editor, piè di pagina) più gli
// stili e gli script di Studio. Il numero di versione negli indirizzi evita che la finestra usi file vecchi.
function buildIndex(m) {
  const v = String(m.built || m.version).replace(/\D/g, '').slice(0, 14) || '1';
  const read = f => fs.readFileSync(path.join(CONTENT, f), 'utf8');
  const langDir = path.join(CONTENT, 'studio', 'lang');
  const langs = fs.existsSync(langDir) ? fs.readdirSync(langDir).filter(f => f.endsWith('.js') && !f.startsWith('_')).sort() : [];
  const tags = langs.map(f => `\t<script defer src='/studio/lang/${f}?v=${v}'></script>\n`).join('');
  const html = (read('globalHTML/header.html') + read('creator/index.html') + read('globalHTML/footer.html'))
    .replace('</head>', `\t<link rel='stylesheet' href='/studio/studio.css?v=${v}'>\n</head>`)
    .replace('<!-- END OF CONTENT -->', `${tags}\t<script defer src='/studio/studio.js?v=${v}'></script>\n<!-- END OF CONTENT -->`)
    .replace("src='/js/creator-23.js'", `src='/js/creator-23.js?v=${v}'`);
  fs.writeFileSync(path.join(CONTENT, 'studio', 'index.html'), html);
}
// Pacchetto da usare: quello dentro l'app o uno scaricato più nuovo (userData/packs/<versione>).
function bestPack() {
  let best = BUNDLED_PACK, ver = readManifest(BUNDLED_PACK).version;
  const packs = path.join(DATA, 'packs');
  if (fs.existsSync(packs)) for (const d of fs.readdirSync(packs)) {
    try { const v = readManifest(path.join(packs, d)).version; if (newer(v, ver)) { best = path.join(packs, d); ver = v; } } catch (e) { /* pacchetto rovinato */ }
  }
  return { dir: best, version: ver };
}

// ---------- Aggiornamenti ----------
async function checkUpdates(win, manual) {
  const repo = CONFIG.updateRepo;
  if (!repo) { if (manual) dialog.showMessageBox(win, { message: T('noRepo') }); return; }
  try {
    const res = await get(`https://api.github.com/repos/${repo}/releases/latest`, { Accept: 'application/vnd.github+json' });
    const rel = JSON.parse(await new Promise(r => { let b = ''; res.on('data', d => b += d); res.on('end', () => r(b)); }));
    const asset = (rel.assets || []).find(a => /^studio-pack-[\d.]+\.tar\.gz$/.test(a.name));
    const ver = asset && asset.name.match(/([\d.]+)\.tar\.gz$/)[1].replace(/\.$/, '');
    const appVer = String(rel.tag_name || '').replace(/^v/, '');
    if (asset && newer(ver, readState().studio)) {
      const dir = path.join(DATA, 'packs', ver);
      fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
      const s = await get(asset.browser_download_url);
      await new Promise((resolve, reject) => { const x = tar.x({ cwd: dir }); s.pipe(x); x.on('finish', resolve); x.on('error', reject); s.on('error', reject); });
      applyPack(dir);
      const r = await dialog.showMessageBox(win, { message: T('updated').replace('{v}', ver), buttons: [T('reload'), T('later')] });
      if (r.response === 0) win.reload();
    } else if (rel.html_url && newer(appVer, app.getVersion())) {
      const r = await dialog.showMessageBox(win, { message: T('newApp').replace('{v}', appVer), buttons: [T('open'), T('later')] });
      if (r.response === 0) shell.openExternal(rel.html_url);
    } else if (manual) dialog.showMessageBox(win, { message: T('upToDate') });
  } catch (e) { if (manual) dialog.showMessageBox(win, { type: 'warning', message: T('updateFailed') + '\n' + e.message }); }
}

// ---------- Testi dell'app (fuori da Studio: menu, avvisi, primo avvio) ----------
const TEXTS = {
  it: { setupTitle: 'Preparazione di Card Studio', setupText: 'Al primo avvio Card Studio scarica Card Conjurer (cornici, simboli e caratteri, circa 2 GB) dal suo archivio pubblico. Serve solo questa volta.', start: 'Scarica e avvia', downloading: 'Scarico Card Conjurer… {mb} MB', applying: 'Preparo Studio…', failed: 'Download non riuscito. Controlla la connessione e riprova.', retry: 'Riprova', quit: 'Esci',
    updates: 'Cerca aggiornamenti…', dataFolder: 'Apri la cartella dei dati', noRepo: 'Gli aggiornamenti non sono ancora attivi.', upToDate: 'Card Studio è aggiornato.', updated: 'Studio è stato aggiornato alla versione {v}.', reload: 'Ricarica ora', later: 'Più tardi', newApp: 'È disponibile Card Studio {v}.', open: 'Apri la pagina', updateFailed: 'Non sono riuscito a cercare aggiornamenti.', redownload: 'Scarica di nuovo Card Conjurer…', redownloadAsk: 'Card Conjurer verrà scaricato di nuovo (circa 2 GB). Le carte salvate restano.', cancel: 'Annulla' },
  en: { setupTitle: 'Setting up Card Studio', setupText: 'On first launch Card Studio downloads Card Conjurer (frames, symbols and fonts, about 2 GB) from its public archive. This is needed only once.', start: 'Download and start', downloading: 'Downloading Card Conjurer… {mb} MB', applying: 'Preparing Studio…', failed: 'Download failed. Check your connection and try again.', retry: 'Try again', quit: 'Quit',
    updates: 'Check for updates…', dataFolder: 'Open the data folder', noRepo: 'Updates are not active yet.', upToDate: 'Card Studio is up to date.', updated: 'Studio was updated to version {v}.', reload: 'Reload now', later: 'Later', newApp: 'Card Studio {v} is available.', open: 'Open the page', updateFailed: "I couldn't check for updates.", redownload: 'Download Card Conjurer again…', redownloadAsk: 'Card Conjurer will be downloaded again (about 2 GB). Saved cards stay.', cancel: 'Cancel' },
};
// Lingua: quella scelta in Studio (salvata dall'app), altrimenti quella del sistema; testi mancanti in inglese.
function lang() { const s = readState().lang; const sys = (app.getLocale() || 'en').slice(0, 2); return s || sys; }
const T = k => ((TEXTS[lang()] || TEXTS.en)[k]) || TEXTS.en[k];

// ---------- Finestre ----------
let mainWin = null;
function buildMenu() {
  const isMac = process.platform === 'darwin';
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(isMac ? [{ role: 'appMenu' }] : []),
    { role: 'fileMenu' },
    { role: 'editMenu' }, // ⌘C, ⌘V, ⌘Z nei campi di testo
    { role: 'viewMenu' },
    { role: 'windowMenu' },
    { role: 'help', submenu: [
      { label: T('updates'), click: () => checkUpdates(mainWin, true) },
      { label: T('dataFolder'), click: () => shell.openPath(DATA) },
      { label: T('redownload'), click: async () => {
        const r = await dialog.showMessageBox(mainWin, { message: T('redownloadAsk'), buttons: [T('start'), T('cancel')], cancelId: 1 });
        if (r.response === 0) { const s = readState(); delete s.cc; writeState(s); app.relaunch(); app.exit(0); }
      } },
    ] },
  ]));
}
function openStudio() {
  mainWin = new BrowserWindow({ width: 1440, height: 920, minWidth: 1024, minHeight: 700, title: 'Card Studio', backgroundColor: '#ffffff', show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, spellcheck: false } });
  mainWin.once('ready-to-show', () => mainWin.show());
  // Link esterni (Scryfall, guide…) nel browser di sistema; tutto il resto resta nell'app.
  mainWin.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(`http://127.0.0.1:${PORT}/`)) return { action: 'allow' };
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWin.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(`http://127.0.0.1:${PORT}/`)) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  mainWin.loadURL(`http://127.0.0.1:${PORT}/studio/`);
  // Solo per le prove: CARDSTUDIO_SNAPSHOT=<file.png> salva l'immagine della finestra e lo stato della pagina, poi esce.
  if (process.env.CARDSTUDIO_SNAPSHOT) mainWin.webContents.once('did-finish-load', () => setTimeout(async () => {
    const img = await mainWin.webContents.capturePage();
    fs.writeFileSync(process.env.CARDSTUDIO_SNAPSHOT, img.toPNG());
    const info = await mainWin.webContents.executeJavaScript(`JSON.stringify({ title: document.title, lang: document.documentElement.lang, app: !!window.cardStudio, studio: !!document.querySelector('.st-bar'), frames: (window.card && card.frames || []).length, libs: typeof window.__studioLibrary })`);
    fs.writeFileSync(process.env.CARDSTUDIO_SNAPSHOT + '.json', info);
    if (process.env.CARDSTUDIO_SNAPSHOT_QUIT) app.quit();
  }, 7000));
  setTimeout(() => checkUpdates(mainWin, false), 4000);
}
function openSetup(manifest) {
  return new Promise(resolve => {
    const win = new BrowserWindow({ width: 560, height: 380, resizable: false, title: 'Card Studio', backgroundColor: '#ffffff',
      webPreferences: { preload: path.join(__dirname, 'setup', 'preload.js'), contextIsolation: true } });
    win.setMenuBarVisibility(false);
    const texts = Object.fromEntries(['setupTitle', 'setupText', 'start', 'downloading', 'applying', 'failed', 'retry', 'quit'].map(k => [k, T(k)]));
    texts.autostart = !!process.env.CARDSTUDIO_AUTOSTART;
    ipcMain.removeHandler('setup:texts'); ipcMain.handle('setup:texts', () => texts);
    ipcMain.removeHandler('setup:quit'); ipcMain.handle('setup:quit', () => app.quit());
    ipcMain.removeHandler('setup:start');
    ipcMain.handle('setup:start', async () => {
      const send = bytes => { if (!win.isDestroyed()) win.webContents.send('setup:progress', bytes); };
      // Solo per le prove: CARDSTUDIO_CC_DIR=<cartella di Card Conjurer> copia da lì invece di scaricare.
      if (process.env.CARDSTUDIO_CC_DIR) await copyLocalCardConjurer(process.env.CARDSTUDIO_CC_DIR, send);
      else await downloadCardConjurer(manifest.ccRepo, manifest.ccCommit, send);
      const s = readState(); s.cc = manifest.ccCommit; writeState(s);
      win.webContents.send('setup:applying');
      resolve(win);
      return true;
    });
    win.loadFile(path.join(__dirname, 'setup', 'setup.html'));
    if (process.env.CARDSTUDIO_SNAPSHOT_SETUP) win.webContents.once('did-finish-load', () => setTimeout(async () => {
      fs.writeFileSync(process.env.CARDSTUDIO_SNAPSHOT_SETUP, (await win.webContents.capturePage()).toPNG()); app.quit();
    }, 1500));
  });
}

// ---------- Avvio ----------
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (mainWin) { if (mainWin.isMinimized()) mainWin.restore(); mainWin.focus(); } });
ipcMain.on('studio:lang', (e, code) => { const s = readState(); if (s.lang !== code) { s.lang = code; writeState(s); buildMenu(); } });
// Stampa: il PDF di Studio si apre nel visore di sistema (Anteprima, Acrobat…), da cui si stampa.
ipcMain.handle('studio:openPdf', async (e, bytes, name) => {
  const file = path.join(app.getPath('temp'), String(name || 'card-studio.pdf').replace(/[^\w.-]+/g, '_'));
  fs.writeFileSync(file, Buffer.from(bytes));
  const err = await shell.openPath(file);
  return !err;
});

app.whenReady().then(async () => {
  buildMenu();
  const pack = bestPack();
  const manifest = readManifest(pack.dir);
  const state = readState();
  let setupWin = null;
  if (state.cc !== manifest.ccCommit || !fs.existsSync(path.join(CONTENT, 'creator'))) setupWin = await openSetup(manifest);
  // Pacchetto cambiato (versione, posizione o data di creazione): lo strato di Studio va ricopiato.
  if (setupWin || state.studio !== manifest.version || state.packDir !== pack.dir || state.built !== manifest.built || !fs.existsSync(path.join(CONTENT, 'studio', 'index.html'))) applyPack(pack.dir);
  try { await startServer(); }
  catch (e) { dialog.showErrorBox('Card Studio', `La porta ${PORT} è occupata da un altro programma. / Port ${PORT} is in use.`); app.quit(); return; }
  openStudio();
  if (setupWin && !setupWin.isDestroyed()) setupWin.close();
});
app.on('window-all-closed', () => app.quit());
