// Ponte tra Studio (pagina) e l'app: stampa del PDF nel visore di sistema e lingua dei menu dell'app.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('cardStudio', {
  app: true,
  openPdf: (bytes, name) => ipcRenderer.invoke('studio:openPdf', bytes, name),
});
window.addEventListener('DOMContentLoaded', () => {
  try { const l = localStorage.getItem('studio-lang'); if (l) ipcRenderer.send('studio:lang', l); } catch (e) { /* niente */ }
});
