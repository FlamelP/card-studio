const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('setup', {
  texts: () => ipcRenderer.invoke('setup:texts'),
  start: () => ipcRenderer.invoke('setup:start'),
  quit: () => ipcRenderer.invoke('setup:quit'),
  onProgress: fn => ipcRenderer.on('setup:progress', (e, b) => fn(b)),
  onApplying: fn => ipcRenderer.on('setup:applying', () => fn()),
});
