const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const { checkBinaries, BIN_DIR } = require('./binManager');

class Downloader {
  constructor() {
    this.currentProcess = null;
  }

  /**
   * Get metadata for a YouTube URL
   */
  async getVideoInfo(url) {
    const { ytDlpPath } = checkBinaries();
    
    return new Promise((resolve, reject) => {
      const args = [
        '--dump-single-json',
        '--no-warnings',
        '--no-playlist',
        '--js-runtimes', 'node',
        url
      ];

      let stdoutData = '';
      let stderrData = '';

      const proc = spawn(ytDlpPath, args);

      proc.stdout.on('data', (data) => {
        stdoutData += data.toString('utf8');
      });

      proc.stderr.on('data', (data) => {
        stderrData += data.toString('utf8');
      });

      proc.on('close', (code) => {
        if (code === 0) {
          try {
            const raw = JSON.parse(stdoutData);
            
            // Extract available heights / resolutions
            const formats = raw.formats || [];
            const videoFormats = formats.filter(f => f.vcodec && f.vcodec !== 'none');
            const availableHeights = Array.from(new Set(
              videoFormats
                .map(f => f.height)
                .filter(h => h && h >= 144)
            )).sort((a, b) => b - a);

            // Extract available subtitles
            const subs = raw.subtitles || {};
            const autoSubs = raw.automatic_captions || {};
            const availableSubLangs = Array.from(new Set([
              ...Object.keys(subs),
              ...Object.keys(autoSubs)
            ])).slice(0, 15);

            // Platform detection
            let platform = 'youtube';
            const extractor = (raw.extractor || raw.extractor_key || '').toLowerCase();
            const lowUrl = url.toLowerCase();
            if (extractor.includes('tiktok') || lowUrl.includes('tiktok.com')) {
              platform = 'tiktok';
            } else if (extractor.includes('twitch') || lowUrl.includes('twitch.tv')) {
              platform = 'twitch';
            } else if (extractor.includes('soundcloud') || lowUrl.includes('soundcloud.com')) {
              platform = 'soundcloud';
            }

            const isVertical = platform === 'tiktok' || lowUrl.includes('/shorts/') || (raw.width && raw.height && raw.height > raw.width);

            const result = {
              id: raw.id,
              platform,
              isVertical: !!isVertical,
              title: raw.title,
              thumbnail: raw.thumbnail || (raw.thumbnails && raw.thumbnails.length ? raw.thumbnails[raw.thumbnails.length - 1].url : ''),
              duration: raw.duration, // in seconds
              durationString: raw.duration_string || formatDuration(raw.duration),
              uploader: raw.uploader || raw.channel || 'Unknown',
              viewCount: raw.view_count,
              availableHeights,
              availableSubLangs,
              hasSubtitles: availableSubLangs.length > 0,
              webpageUrl: raw.webpage_url || url,
              has4k: availableHeights.some(h => h >= 2160),
              has1080p: availableHeights.some(h => h >= 1080)
            };

            resolve(result);
          } catch (err) {
            reject(new Error(`Failed to parse video info: ${err.message}`));
          }
        } else {
          reject(new Error(stderrData || `yt-dlp exited with code ${code}`));
        }
      });

      proc.on('error', (err) => reject(err));
    });
  }

  /**
   * Start downloading with preset or custom options
   */
  startDownload(options, onProgress, onComplete, onError) {
    const { url, outputDir, preset, customHeight, downloadSubtitles, subLangs, customTitle, timeRange } = options;
    const { ytDlpPath, ffmpegPath } = checkBinaries();

    // Default download directory: user's Downloads or specified outputDir
    const saveDir = outputDir || path.join(require('os').homedir(), 'Downloads');
    if (!fs.existsSync(saveDir)) {
      fs.mkdirSync(saveDir, { recursive: true });
    }

    // Custom filename or YouTube title
    let filenamePattern = '%(title)s.%(ext)s';
    if (customTitle && customTitle.trim()) {
      // Sanitize Windows invalid filename characters: \ / : * ? " < > |
      const sanitized = customTitle.trim().replace(/[\\/:*?"<>|]/g, '_');
      filenamePattern = `${sanitized}.%(ext)s`;
    }

    const outputTemplate = path.join(saveDir, filenamePattern);

    const args = [
      '--newline',
      '--no-playlist',
      '--js-runtimes', 'node',
      '-o', outputTemplate
    ];

    // Time Range Trimming (--download-sections)
    if (timeRange && timeRange.enabled && (timeRange.start || timeRange.end)) {
      const startTime = timeRange.start ? timeRange.start.trim() : '00:00:00';
      const endTime = timeRange.end ? timeRange.end.trim() : '';
      args.push('--download-sections', `*${startTime}-${endTime}`);
      args.push('--force-keyframes-at-cuts');
    }

    // Subtitles support (.SRT)
    if (downloadSubtitles) {
      args.push('--write-subs', '--write-auto-subs');
      if (subLangs && subLangs !== 'all') {
        args.push('--sub-langs', `${subLangs}.*`);
      } else {
        args.push('--sub-langs', 'ru.*,en.*');
      }
      args.push('--convert-subs', 'srt');
    }

    // Include FFmpeg location if present in bin/
    const localFfmpeg = path.join(BIN_DIR, 'ffmpeg.exe');
    if (fs.existsSync(localFfmpeg)) {
      args.push('--ffmpeg-location', BIN_DIR);
    }

    // Configure format based on preset
    switch (preset) {
      case 'best':
        // Best video + audio merged into MP4/MKV
        args.push('-f', 'bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4] / bv*+ba/b', '--merge-output-format', 'mp4');
        break;

      case '1080p':
        // 1080p MP4 optimized for editing suites
        args.push('-f', 'bv*[height<=1080][ext=mp4]+ba[ext=m4a]/b[height<=1080][ext=mp4] / bv*[height<=1080]+ba/b[height<=1080]', '--merge-output-format', 'mp4');
        break;

      case '4k':
        // Up to 4K (2160p)
        args.push('-f', 'bv*[height<=2160]+ba/b[height<=2160]', '--merge-output-format', 'mp4');
        break;

      case '720p':
        args.push('-f', 'bv*[height<=720][ext=mp4]+ba[ext=m4a]/b[height<=720][ext=mp4] / bv*[height<=720]+ba/b[height<=720]', '--merge-output-format', 'mp4');
        break;

      case 'audio-wav':
        // Lossless WAV for audio editing / DAWs
        args.push('-x', '--audio-format', 'wav');
        break;

      case 'audio-mp3':
        // MP3 320k high quality
        args.push('-x', '--audio-format', 'mp3', '--audio-quality', '0');
        break;

      case 'custom':
        if (customHeight) {
          args.push('-f', `bv*[height<=${customHeight}]+ba/b[height<=${customHeight}]`, '--merge-output-format', 'mp4');
        } else {
          args.push('-f', 'bv*+ba/b', '--merge-output-format', 'mp4');
        }
        break;

      default:
        args.push('-f', 'bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4] / bv*+ba/b', '--merge-output-format', 'mp4');
    }

    args.push('--encoding', 'utf-8');
    args.push(url);

    this.currentProcess = spawn(ytDlpPath, args, {
      env: {
        ...process.env,
        PYTHONIOENCODING: 'utf-8',
        PYTHONUTF8: '1'
      }
    });

    let downloadedFilePath = '';

    this.currentProcess.stdout.on('data', (data) => {
      const line = data.toString('utf8');
      
      // Parse progress: [download]  42.5% of ~ 150.23MiB at 4.20MiB/s ETA 00:12
      const progressMatch = line.match(/\[download\]\s+([\d\.]+)%\s+of\s+~?([\d\.]+\w+)\s+at\s+([\d\.]+\w+\/s)\s+ETA\s+([\d\:]+)/i) ||
                            line.match(/\[download\]\s+([\d\.]+)%\s+of\s+~?([\d\.]+\w+)/i);
      
      if (progressMatch) {
        onProgress({
          stage: 'downloading',
          percent: parseFloat(progressMatch[1]),
          totalSize: progressMatch[2] || '',
          speed: progressMatch[3] || '',
          eta: progressMatch[4] || '',
          raw: line.trim()
        });
      }

      // Check for merging stage
      if (line.includes('[Merger]') || line.includes('Merging formats')) {
        onProgress({
          stage: 'merging',
          percent: 99,
          statusText: 'Склейка аудио и видео (FFmpeg)...'
        });
      }

      // Check for destination path
      if (line.includes('Destination:') || line.includes('Merging formats into') || line.includes('[ExtractAudio]')) {
        const destMatch = line.match(/Destination:\s*(.+)/i) || 
                          line.match(/Merging formats into "(.+)"/i) ||
                          line.match(/Destination audio:\s*(.+)/i);
        if (destMatch && destMatch[1]) {
          downloadedFilePath = destMatch[1].trim().replace(/^"|"$/g, '');
        }
      }
    });

    this.currentProcess.stderr.on('data', (data) => {
      console.error('yt-dlp stderr:', data.toString());
    });

    this.currentProcess.on('close', (code) => {
      this.currentProcess = null;
      if (code === 0) {
        // Bulletproof check: verify if downloadedFilePath exists or find latest modified file in saveDir
        if (!downloadedFilePath || !fs.existsSync(downloadedFilePath)) {
          try {
            const files = fs.readdirSync(saveDir);
            let newestFile = null;
            let newestMtime = 0;
            for (const f of files) {
              const fullPath = path.join(saveDir, f);
              const stat = fs.statSync(fullPath);
              if (stat.isFile() && stat.mtimeMs > newestMtime) {
                newestMtime = stat.mtimeMs;
                newestFile = fullPath;
              }
            }
            if (newestFile && (Date.now() - newestMtime < 120000)) {
              downloadedFilePath = newestFile;
            }
          } catch (e) {
            console.error('Error finding recent file:', e);
          }
        }

        onComplete({
          success: true,
          saveDir,
          downloadedFilePath: downloadedFilePath || saveDir
        });
      } else {
        onError(new Error(`Загрузка прервана или завершилась с ошибкой (код ${code})`));
      }
    });

    this.currentProcess.on('error', (err) => {
      this.currentProcess = null;
      onError(err);
    });
  }

  /**
   * Cancel ongoing download
   */
  cancelDownload() {
    if (this.currentProcess) {
      try {
        this.currentProcess.kill('SIGKILL');
      } catch (e) {
        // ignore
      }
      this.currentProcess = null;
      return true;
    }
    return false;
  }
}

function formatDuration(seconds) {
  if (!seconds) return '0:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

module.exports = new Downloader();
