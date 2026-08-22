const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getVideoInfo: (url) => ipcRenderer.invoke('get-video-info', url),
  startDownload: (options) => ipcRenderer.invoke('start-download', options),
  cancelDownload: () => ipcRenderer.invoke('cancel-download'),
  selectFolder: () => ipcRenderer.invoke('select-folder'),
  openFolder: (folderPath) => ipcRenderer.invoke('open-folder', folderPath),
  startDrag: (filePath) => ipcRenderer.send('start-drag', filePath),
  readClipboard: () => ipcRenderer.invoke('read-clipboard'),
  checkBinaries: () => ipcRenderer.invoke('check-binaries'),
  installBinaries: () => ipcRenderer.invoke('install-binaries'),
  getBackgrounds: () => ipcRenderer.invoke('get-backgrounds'),
  getBackgroundImageData: (fileName) => ipcRenderer.invoke('get-background-image-data', fileName),
  getEngineVersion: () => ipcRenderer.invoke('get-engine-version'),
  updateEngine: () => ipcRenderer.invoke('update-engine'),

  // Event listeners
  onDownloadProgress: (callback) => {
    const handler = (event, data) => callback(data);
    ipcRenderer.on('download-progress', handler);
    return () => ipcRenderer.removeListener('download-progress', handler);
  },
  onDownloadComplete: (callback) => {
    const handler = (event, data) => callback(data);
    ipcRenderer.on('download-complete', handler);
    return () => ipcRenderer.removeListener('download-complete', handler);
  },
  onDownloadError: (callback) => {
    const handler = (event, data) => callback(data);
    ipcRenderer.on('download-error', handler);
    return () => ipcRenderer.removeListener('download-error', handler);
  },
  onBinaryInstallProgress: (callback) => {
    const handler = (event, data) => callback(data);
    ipcRenderer.on('binary-install-progress', handler);
    return () => ipcRenderer.removeListener('binary-install-progress', handler);
  },
  onEngineUpdateProgress: (callback) => {
    const handler = (event, data) => callback(data);
    ipcRenderer.on('engine-update-progress', handler);
    return () => ipcRenderer.removeListener('engine-update-progress', handler);
  }
});
