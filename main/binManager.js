const path = require('path');
const fs = require('fs');
const https = require('https');
const http = require('http');
const { spawn } = require('child_process');

function getBinDir() {
  if (process.resourcesPath) {
    const resBin = path.join(process.resourcesPath, 'bin');
    if (fs.existsSync(resBin)) {
      return resBin;
    }
  }
  return path.join(__dirname, '..', 'bin');
}

const BIN_DIR = getBinDir();

function ensureBinDir() {
  const dir = getBinDir();
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function getYtDlpPath() {
  const dir = getBinDir();
  const localYtDlp = path.join(dir, 'yt-dlp.exe');
  if (fs.existsSync(localYtDlp)) {
    return localYtDlp;
  }
  return 'yt-dlp';
}

function getFfmpegPath() {
  const dir = getBinDir();
  const localFfmpeg = path.join(dir, 'ffmpeg.exe');
  if (fs.existsSync(localFfmpeg)) {
    return localFfmpeg;
  }
  return 'ffmpeg';
}

function getYtDlpVersion() {
  return new Promise((resolve) => {
    const ytPath = getYtDlpPath();
    const proc = spawn(ytPath, ['--version']);
    let output = '';

    proc.stdout.on('data', (d) => { output += d.toString(); });
    proc.on('close', (code) => {
      if (code === 0 && output.trim()) {
        resolve(output.trim());
      } else {
        resolve('Неизвестно');
      }
    });
    proc.on('error', () => resolve('Не установлен'));
  });
}

function checkBinaries() {
  ensureBinDir();
  const dir = getBinDir();
  const localYtDlp = path.join(dir, 'yt-dlp.exe');
  const localFfmpeg = path.join(dir, 'ffmpeg.exe');

  return {
    ytDlp: fs.existsSync(localYtDlp),
    ffmpeg: fs.existsSync(localFfmpeg),
    binDir: dir,
    ytDlpPath: getYtDlpPath(),
    ffmpegPath: getFfmpegPath()
  };
}

/**
 * Downloads a file following HTTP 301/302 redirects with progress callback
 */
function downloadFile(url, destPath, onProgress) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(destPath);

    function requestWithRedirect(currentUrl) {
      const protocol = currentUrl.startsWith('https') ? https : http;

      const req = protocol.get(currentUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) YT-Downloader-App'
        }
      }, (response) => {
        if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
          return requestWithRedirect(response.headers.location);
        }

        if (response.statusCode !== 200) {
          file.close();
          fs.unlink(destPath, () => {});
          return reject(new Error(`Download failed with status code ${response.statusCode}`));
        }

        const totalBytes = parseInt(response.headers['content-length'] || '0', 10);
        let downloadedBytes = 0;

        response.on('data', (chunk) => {
          downloadedBytes += chunk.length;
          file.write(chunk);
          if (totalBytes > 0 && onProgress) {
            const percent = Math.round((downloadedBytes / totalBytes) * 100);
            onProgress({ downloadedBytes, totalBytes, percent });
          }
        });

        response.on('end', () => {
          file.end();
          file.on('finish', () => resolve(destPath));
        });

        response.on('error', (err) => {
          file.close();
          fs.unlink(destPath, () => {});
          reject(err);
        });
      });

      req.on('error', (err) => {
        file.close();
        fs.unlink(destPath, () => {});
        reject(err);
      });
    }

    requestWithRedirect(url);
  });
}

/**
 * Downloads yt-dlp.exe to bin/
 */
async function downloadYtDlp(onProgress) {
  ensureBinDir();
  const dest = path.join(BIN_DIR, 'yt-dlp.exe');
  const url = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe';
  return downloadFile(url, dest, onProgress);
}

/**
 * Downloads standalone ffmpeg.exe for Windows
 */
async function downloadFfmpeg(onProgress) {
  ensureBinDir();
  const dest = path.join(BIN_DIR, 'ffmpeg.exe');
  // Use official yt-dlp FFmpeg static build standalone direct executable or zip
  const url = 'https://github.com/yt-dlp/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-win64-gpl.zip';
  const zipDest = path.join(BIN_DIR, 'ffmpeg.zip');

  await downloadFile(url, zipDest, onProgress);

  // Extract ffmpeg.exe from zip using PowerShell Expand-Archive (built into all Windows)
  return new Promise((resolve, reject) => {
    const ps = spawn('powershell.exe', [
      '-NoProfile',
      '-Command',
      `Expand-Archive -Path '${zipDest}' -DestinationPath '${BIN_DIR}\\ffmpeg_temp' -Force; ` +
      `Get-ChildItem -Path '${BIN_DIR}\\ffmpeg_temp' -Filter 'ffmpeg.exe' -Recurse | Copy-Item -Destination '${BIN_DIR}\\ffmpeg.exe' -Force; ` +
      `Remove-Item -Path '${BIN_DIR}\\ffmpeg_temp' -Recurse -Force; ` +
      `Remove-Item -Path '${zipDest}' -Force`
    ]);

    ps.on('close', (code) => {
      if (code === 0 && fs.existsSync(dest)) {
        resolve(dest);
      } else {
        reject(new Error(`Failed to extract ffmpeg.exe (exit code: ${code})`));
      }
    });

    ps.on('error', (err) => reject(err));
  });
}

/**
 * Updates yt-dlp.exe to the latest GitHub release
 */
async function updateYtDlp(onProgress) {
  const dir = getBinDir();
  const tempDest = path.join(dir, 'yt-dlp_temp.exe');
  const targetDest = path.join(dir, 'yt-dlp.exe');
  const url = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe';

  await downloadFile(url, tempDest, onProgress);

  // Replace old binary with new binary
  if (fs.existsSync(tempDest)) {
    if (fs.existsSync(targetDest)) {
      try {
        fs.unlinkSync(targetDest);
      } catch (e) {
        // If file is busy, rename first
        fs.renameSync(targetDest, path.join(dir, `yt-dlp_old_${Date.now()}.exe`));
      }
    }
    fs.renameSync(tempDest, targetDest);
  }

  return getYtDlpVersion();
}

module.exports = {
  checkBinaries,
  downloadYtDlp,
  downloadFfmpeg,
  getYtDlpPath,
  getFfmpegPath,
  getYtDlpVersion,
  updateYtDlp,
  BIN_DIR
};
