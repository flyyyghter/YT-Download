const { app, BrowserWindow, ipcMain, dialog, shell, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
const downloader = require('./downloader');
const { checkBinaries, downloadYtDlp, downloadFfmpeg, getYtDlpVersion, updateYtDlp } = require('./binManager');

// Configure clean dedicated app name and suppress GPU shader cache collision warnings
app.name = 'OmniClip';
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');

let mainWindow = null;

function getAppIconPath() {
  const iconIco = path.join(__dirname, '..', 'build', 'icon.ico');
  const iconPng = path.join(__dirname, '..', 'build', 'icon.png');
  if (fs.existsSync(iconIco)) return iconIco;
  if (fs.existsSync(iconPng)) return iconPng;
  return undefined;
}

function getBackgroundDir() {
  if (app.isPackaged) {
    const resBg = path.join(process.resourcesPath, 'background');
    if (fs.existsSync(resBg)) return resBg;
  }
  return path.join(__dirname, '..', 'background');
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 960,
    height: 780,
    minWidth: 800,
    minHeight: 650,
    backgroundColor: '#08090C',
    title: 'OmniClip',
    icon: getAppIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true
    },
    autoHideMenuBar: true
  });

  const distIndexPath = path.join(__dirname, '..', 'dist', 'index.html');
  const isDev = process.env.NODE_ENV === 'development';

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173').catch(() => {
      mainWindow.loadFile(distIndexPath);
    });
  } else {
    mainWindow.loadFile(distIndexPath);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// ==================== IPC HANDLERS ====================

// Check binaries status
ipcMain.handle('check-binaries', async () => {
  return checkBinaries();
});

// Get installed engine (yt-dlp) version
ipcMain.handle('get-engine-version', async () => {
  return await getYtDlpVersion();
});

// Update engine (yt-dlp) to latest version
ipcMain.handle('update-engine', async (event) => {
  try {
    const newVersion = await updateYtDlp((prog) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('engine-update-progress', prog);
      }
    });
    return { success: true, version: newVersion };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Install missing binaries (yt-dlp and ffmpeg)
ipcMain.handle('install-binaries', async (event) => {
  const status = checkBinaries();
  
  if (!status.ytDlp) {
    event.sender.send('binary-install-progress', {
      name: 'yt-dlp',
      statusText: 'Загрузка модуля yt-dlp.exe...',
      percent: 0
    });

    await downloadYtDlp((prog) => {
      event.sender.send('binary-install-progress', {
        name: 'yt-dlp',
        statusText: `Загрузка yt-dlp.exe (${prog.percent}%)`,
        percent: prog.percent
      });
    });
  }

  if (!status.ffmpeg) {
    event.sender.send('binary-install-progress', {
      name: 'ffmpeg',
      statusText: 'Загрузка FFmpeg (для склейки 1080p/4K и извлечения аудио)...',
      percent: 0
    });

    await downloadFfmpeg((prog) => {
      event.sender.send('binary-install-progress', {
        name: 'ffmpeg',
        statusText: `Загрузка FFmpeg (${prog.percent}%)`,
        percent: prog.percent
      });
    });
  }

  return checkBinaries();
});

// Get Video Info
ipcMain.handle('get-video-info', async (event, url) => {
  try {
    return await downloader.getVideoInfo(url);
  } catch (error) {
    throw new Error(error.message || 'Не удалось получить информацию о видео');
  }
});

// Start Download
ipcMain.handle('start-download', async (event, options) => {
  return new Promise((resolve, reject) => {
    downloader.startDownload(
      options,
      (progress) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('download-progress', progress);
        }
      },
      (completeData) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('download-complete', completeData);
        }
        resolve(completeData);
      },
      (error) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('download-error', { message: error.message });
        }
        reject(error);
      }
    );
  });
});

// Cancel Download
ipcMain.handle('cancel-download', async () => {
  return downloader.cancelDownload();
});

// Select folder dialog
ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory', 'createDirectory'],
    title: 'Выберите папку для сохранения видео/аудио'
  });

  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

// Open folder or reveal file in Explorer
ipcMain.handle('open-folder', async (event, targetPath) => {
  if (!targetPath) return false;

  if (fs.existsSync(targetPath)) {
    const stat = fs.statSync(targetPath);
    if (stat.isFile()) {
      shell.showItemInFolder(targetPath);
      return true;
    } else if (stat.isDirectory()) {
      await shell.openPath(targetPath);
      return true;
    }
  }

  // Fallback: try opening path directly
  await shell.openPath(targetPath);
  return true;
});

// Native Drag-Out support (drag downloaded file straight into video editors / Premiere / DaVinci)
ipcMain.on('start-drag', (event, filePath) => {
  if (filePath && fs.existsSync(filePath)) {
    const icon = getAppIconPath() || path.join(__dirname, '..', 'build', 'icon.png');
    event.sender.startDrag({
      file: filePath,
      icon: icon
    });
  }
});

// Read clipboard (support YouTube, TikTok, Twitch, SoundCloud)
ipcMain.handle('read-clipboard', async () => {
  const text = clipboard.readText().trim();
  const validDomains = [
    'youtube.com/', 'youtu.be/',
    'tiktok.com/', 'vt.tiktok.com/',
    'twitch.tv/', 'clips.twitch.tv/',
    'soundcloud.com/'
  ];
  
  const isSupported = validDomains.some(domain => text.includes(domain));
  if (isSupported) {
    return text;
  }
  return text;
});

// Get list of background images from background/ folder
ipcMain.handle('get-backgrounds', async () => {
  const bgDir = getBackgroundDir();
  if (!fs.existsSync(bgDir)) {
    return [];
  }
  try {
    const files = fs.readdirSync(bgDir);
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
    return files
      .filter(f => imageExtensions.includes(path.extname(f).toLowerCase()))
      .map(f => ({
        name: f,
        displayName: f.replace(/[-_]/g, ' ').replace(/\.[^/.]+$/, '')
      }));
  } catch (err) {
    console.error('Error reading backgrounds:', err);
    return [];
  }
});

// Get background image data as Data URL
ipcMain.handle('get-background-image-data', async (event, fileName) => {
  const bgDir = getBackgroundDir();
  const filePath = path.join(bgDir, fileName);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  try {
    const buffer = fs.readFileSync(filePath);
    const ext = path.extname(fileName).toLowerCase().replace('.', '');
    const mime = ext === 'jpg' ? 'jpeg' : ext;
    return `data:image/${mime};base64,${buffer.toString('base64')}`;
  } catch (err) {
    console.error('Error reading background file:', err);
    return null;
  }
});
