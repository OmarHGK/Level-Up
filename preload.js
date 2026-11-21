const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  load: () => ipcRenderer.invoke('load'),
  save: d => ipcRenderer.invoke('save', d),
  exportData: d => ipcRenderer.invoke('export', d),
  importData: () => ipcRenderer.invoke('import'),
  // Frameless window controls (custom title bar)
  winMinimize: () => ipcRenderer.invoke('win:minimize'),
  winToggleMax: () => ipcRenderer.invoke('win:toggleMax'),
  winClose: () => ipcRenderer.invoke('win:close'),
  winIsMax: () => ipcRenderer.invoke('win:isMax'),
  onWinState: cb => ipcRenderer.on('win:state', (_, m) => cb(m)),
  winResizeStart: () => ipcRenderer.send('win:resizeStart'),
  winResize: (edge, dx, dy) => ipcRenderer.send('win:resize', edge, dx, dy),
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