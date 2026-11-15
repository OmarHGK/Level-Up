const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  load: () => ipcRenderer.invoke('load'),
  save: d => ipcRenderer.invoke('save', d),
  exportData: d => ipcRenderer.invoke('export', d),
  importData: () => ipcRenderer.invoke('import'),
  // Which optional character PNGs exist in assets/characters/
  scanCharacters: () => ipcRenderer.invoke('chars:scan'),
  // AI assistant (the API key never reaches the page)
  aiStatus: () => ipcRenderer.invoke('ai:status'),
  aiSaveKey: (key, model) => ipcRenderer.invoke('ai:saveKey', key, model),
  aiClearKey: () => ipcRenderer.invoke('ai:clearKey'),
  aiAsk: payload => ipcRenderer.invoke('ai:ask', payload),
  onAiProgress: cb => ipcRenderer.on('ai:progress', (_, t) => cb(t)),
  aiOpenKeyPage: () => ipcRenderer.invoke('ai:openKeyPage')
});
