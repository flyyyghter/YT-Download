import React, { useState, useEffect } from 'react';
import { 
  Download, 
  Clipboard, 
  Folder, 
  FolderOpen, 
  Film, 
  Music, 
  Sparkles, 
  CheckCircle, 
  AlertCircle, 
  RefreshCw, 
  XCircle,
  FileVideo,
  Layers,
  Settings,
  HardDrive,
  Play,
  X,
  Sliders,
  Type,
  FileText,
  Cpu,
  Image as ImageIcon
} from 'lucide-react';

const AVAILABLE_FONTS = [
  { id: 'Open Sans', name: 'Open Sans', subtitle: 'По умолчанию / Чистый гротеск', family: "'Open Sans', sans-serif" },
  { id: 'Oswald', name: 'Oswald', subtitle: 'Узкий / Кинематографичный', family: "'Oswald', sans-serif" },
  { id: 'Cormorant Garamond', name: 'Cormorant Garamond', subtitle: 'Антиква / Элегантный', family: "'Cormorant Garamond', serif" },
  { id: 'Changa One', name: 'Changa One', subtitle: 'Массивный / Акцентный', family: "'Changa One', display" },
  { id: 'Tiny5', name: 'Tiny5', subtitle: 'Пиксельный / Ретро 8-бит', family: "'Tiny5', sans-serif" }
];

export default function App() {
  const [url, setUrl] = useState('');
  const [loadingInfo, setLoadingInfo] = useState(false);
  const [videoInfo, setVideoInfo] = useState(null);
  const [error, setError] = useState(null);
  
  // Settings & Presets
  const [preset, setPreset] = useState('1080p'); // '1080p', '4k', 'best', 'audio-wav', 'audio-mp3', 'custom'
  const [customHeight, setCustomHeight] = useState('1080');
  const [saveDir, setSaveDir] = useState('');
  const [downloadSubs, setDownloadSubs] = useState(false);
  const [subLang, setSubLang] = useState('ru,en');
  
  // Download State
  const [isDownloading, setIsDownloading] = useState(false);
  const [progress, setProgress] = useState(null);
  const [downloadSuccess, setDownloadSuccess] = useState(null);

  // System/Binary State
  const [binStatus, setBinStatus] = useState(null);
  const [installingBins, setInstallingBins] = useState(false);
  const [installProgress, setInstallProgress] = useState('');
  const [engineVersion, setEngineVersion] = useState('');
  const [updatingEngine, setUpdatingEngine] = useState(false);
  const [engineProgress, setEngineProgress] = useState(null);
  const [engineMessage, setEngineMessage] = useState('');

  // Download History
  const [history, setHistory] = useState([]);

  // Appearance Settings State
  const [showSettings, setShowSettings] = useState(false);
  const [selectedFont, setSelectedFont] = useState(() => localStorage.getItem('yt_downloader_font') || 'Open Sans');
  const [backgroundsList, setBackgroundsList] = useState([]);
  const [selectedBg, setSelectedBg] = useState(() => localStorage.getItem('yt_downloader_bg') || 'default');
  const [bgDataUrl, setBgDataUrl] = useState(null);
  const [bgOpacity, setBgOpacity] = useState(() => parseFloat(localStorage.getItem('yt_downloader_bg_opacity') || '0.75'));
  const [bgBlur, setBgBlur] = useState(() => parseInt(localStorage.getItem('yt_downloader_bg_blur') || '2', 10));

  // Dynamic Font Application
  useEffect(() => {
    const fontObj = AVAILABLE_FONTS.find(f => f.id === selectedFont) || AVAILABLE_FONTS[0];
    document.documentElement.style.setProperty('--font-main', fontObj.family);
    localStorage.setItem('yt_downloader_font', selectedFont);
  }, [selectedFont]);

  // On Mount: check binaries, load backgrounds, and get engine version
  useEffect(() => {
    checkSystemBinaries();
    loadBackgroundsList();

    if (window.electronAPI) {
      window.electronAPI.getEngineVersion().then(ver => setEngineVersion(ver));

      const unsubProgress = window.electronAPI.onDownloadProgress((data) => {
        setProgress(data);
      });

      const unsubComplete = window.electronAPI.onDownloadComplete((data) => {
        setIsDownloading(false);
        setDownloadSuccess(data);
        setProgress(null);
        if (videoInfo) {
          setHistory(prev => [
            {
              id: Date.now(),
              title: videoInfo.title,
              preset,
              filePath: data.downloadedFilePath,
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            },
            ...prev
          ]);
        }
      });

      const unsubError = window.electronAPI.onDownloadError((err) => {
        setIsDownloading(false);
        setProgress(null);
        setError(err.message || 'Ошибка при скачивании');
      });

      const unsubBinProg = window.electronAPI.onBinaryInstallProgress((prog) => {
        setInstallProgress(`${prog.statusText}`);
      });

      const unsubEngineProg = window.electronAPI.onEngineUpdateProgress((prog) => {
        setEngineProgress(prog.percent);
      });

      return () => {
        unsubProgress();
        unsubComplete();
        unsubError();
        unsubBinProg();
        unsubEngineProg();
      };
    }
  }, [videoInfo, preset]);

  // Load Background Image Data when selectedBg changes
  useEffect(() => {
    if (selectedBg === 'default' || !selectedBg) {
      setBgDataUrl(null);
      localStorage.setItem('yt_downloader_bg', 'default');
      return;
    }

    if (window.electronAPI) {
      window.electronAPI.getBackgroundImageData(selectedBg).then((data) => {
        if (data) {
          setBgDataUrl(data);
          localStorage.setItem('yt_downloader_bg', selectedBg);
        }
      });
    }
  }, [selectedBg]);

  async function loadBackgroundsList() {
    if (window.electronAPI) {
      const list = await window.electronAPI.getBackgrounds();
      setBackgroundsList(list);
      
      const saved = localStorage.getItem('yt_downloader_bg');
      if (saved && saved !== 'default') {
        const found = list.some(b => b.name === saved);
        if (found) {
          setSelectedBg(saved);
        }
      }
    }
  }

  async function checkSystemBinaries() {
    if (!window.electronAPI) return;
    try {
      const status = await window.electronAPI.checkBinaries();
      setBinStatus(status);
      if (!status.ytDlp || !status.ffmpeg) {
        autoInstallBinaries();
      }
    } catch (err) {
      console.error('Binary check failed:', err);
    }
  }

  async function autoInstallBinaries() {
    if (!window.electronAPI) return;
    setInstallingBins(true);
    try {
      const status = await window.electronAPI.installBinaries();
      setBinStatus(status);
    } catch (err) {
      setError('Не удалось загрузить вспомогательные модули (yt-dlp/ffmpeg). Проверьте интернет-соединение.');
    } finally {
      setInstallingBins(false);
      setInstallProgress('');
    }
  }

  // Update yt-dlp core
  async function handleUpdateEngine() {
    if (!window.electronAPI) return;
    setUpdatingEngine(true);
    setEngineMessage('');
    try {
      const res = await window.electronAPI.updateEngine();
      if (res.success) {
        setEngineVersion(res.version);
        setEngineMessage(`Ядро yt-dlp успешно обновлено до версии ${res.version}`);
      } else {
        setEngineMessage(`Ошибка при обновлении: ${res.error}`);
      }
    } catch (err) {
      setEngineMessage(`Ошибка: ${err.message}`);
    } finally {
      setUpdatingEngine(false);
      setEngineProgress(null);
    }
  }

  // Handle Paste from Clipboard
  async function handlePaste() {
    setError(null);
    if (window.electronAPI) {
      const text = await window.electronAPI.readClipboard();
      if (text) {
        setUrl(text);
        if (text.includes('youtube.com/') || text.includes('youtu.be/')) {
          fetchVideoMetadata(text);
        }
      }
    }
  }

  // Fetch video metadata
  async function fetchVideoMetadata(targetUrl = url) {
    const cleanUrl = targetUrl.trim();
    if (!cleanUrl) {
      setError('Пожалуйста, вставьте ссылку на YouTube');
      return;
    }

    setLoadingInfo(true);
    setError(null);
    setDownloadSuccess(null);

    try {
      if (window.electronAPI) {
        const info = await window.electronAPI.getVideoInfo(cleanUrl);
        setVideoInfo(info);
        if (info.has1080p) {
          setPreset('1080p');
        } else if (info.has4k) {
          setPreset('4k');
        } else {
          setPreset('best');
        }
      }
    } catch (err) {
      setError(err.message || 'Ошибка загрузки информации о видео');
    } finally {
      setLoadingInfo(false);
    }
  }

  // Select Save Folder
  async function handleSelectFolder() {
    if (window.electronAPI) {
      const selected = await window.electronAPI.selectFolder();
      if (selected) {
        setSaveDir(selected);
      }
    }
  }

  // Start Download
  async function handleStartDownload() {
    if (!videoInfo && !url) return;
    setError(null);
    setDownloadSuccess(null);
    setIsDownloading(true);
    setProgress({ stage: 'start', percent: 0, speed: 'Подготовка...', eta: '' });

    try {
      if (window.electronAPI) {
        await window.electronAPI.startDownload({
          url: url.trim(),
          outputDir: saveDir,
          preset,
          customHeight: preset === 'custom' ? customHeight : null,
          downloadSubtitles: downloadSubs,
          subLangs: subLang
        });
      }
    } catch (err) {
      setError(err.message || 'Ошибка при скачивании');
      setIsDownloading(false);
    }
  }

  // Cancel Download
  async function handleCancelDownload() {
    if (window.electronAPI) {
      await window.electronAPI.cancelDownload();
      setIsDownloading(false);
      setProgress(null);
    }
  }

  // Open file in Explorer
  async function handleOpenFile(targetPath) {
    if (window.electronAPI && targetPath) {
      await window.electronAPI.openFolder(targetPath);
    }
  }

  // Background style calculation
  const containerStyle = bgDataUrl ? {
    backgroundImage: `url("${bgDataUrl}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundAttachment: 'fixed'
  } : {};

  return (
    <div className="app-container" style={containerStyle}>
      {/* Background Dimming & Blur Overlay */}
      {bgDataUrl && (
        <div 
          className="bg-backdrop-overlay" 
          style={{ 
            backgroundColor: `rgba(11, 14, 20, ${bgOpacity})`,
            backdropFilter: `blur(${bgBlur}px)`
          }}
        />
      )}

      {/* Top Navbar */}
      <header className="app-header">
        <div className="header-left">
          <div className="logo-icon">
            <Film className="icon-film" />
          </div>
          <div>
            <h1 className="app-title">YT Downloader</h1>
          </div>
        </div>

        <div className="header-right">
          <button 
            className="btn-settings" 
            onClick={() => setShowSettings(true)}
            title="Настройки фона, шрифта и движка"
          >
            <Settings size={18} />
            <span>Настройки</span>
          </button>
        </div>
      </header>

      {/* Installing Banner */}
      {installingBins && (
        <div className="install-banner">
          <RefreshCw className="spin" size={18} />
          <div>
            <strong>Первоначальная настройка:</strong> {installProgress || 'Загрузка необходимых компонентов...'}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="app-main">
        {/* Input Bar */}
        <section className="input-section glass-panel">
          <div className="input-row">
            <div className="input-wrapper">
              <input
                type="text"
                placeholder="Вставьте ссылку на YouTube (видео, Shorts, музыку)..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchVideoMetadata()}
                disabled={isDownloading}
                className="url-input"
              />
              {url && (
                <button className="btn-clear" onClick={() => { setUrl(''); setVideoInfo(null); }}>
                  <XCircle size={16} />
                </button>
              )}
            </div>

            <button 
              className="btn btn-secondary" 
              onClick={handlePaste}
              disabled={isDownloading}
              title="Вставить из буфера обмена"
            >
              <Clipboard size={18} />
              <span>Вставить</span>
            </button>

            <button 
              className="btn btn-primary" 
              onClick={() => fetchVideoMetadata()} 
              disabled={loadingInfo || isDownloading || !url.trim()}
            >
              {loadingInfo ? (
                <>
                  <RefreshCw className="spin" size={18} />
                  <span>Поиск...</span>
                </>
              ) : (
                <>
                  <Play size={18} />
                  <span>Найти</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Error Alert */}
        {error && (
          <div className="alert alert-error">
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        )}

        {/* Video Card Preview */}
        {videoInfo && (
          <section className="video-card glass-panel animate-fade-in">
            <div className="video-thumb-container">
              {videoInfo.thumbnail ? (
                <img src={videoInfo.thumbnail} alt="Thumbnail" className="video-thumbnail" />
              ) : (
                <div className="thumb-placeholder"><FileVideo size={48} /></div>
              )}
              {videoInfo.durationString && (
                <span className="duration-tag">{videoInfo.durationString}</span>
              )}
            </div>

            <div className="video-details">
              <h2 className="video-title" title={videoInfo.title}>{videoInfo.title}</h2>
              <div className="video-meta">
                <span className="uploader-name">👤 {videoInfo.uploader}</span>
                {videoInfo.has4k && <span className="chip chip-gold">4K UHD</span>}
                {videoInfo.has1080p && <span className="chip chip-blue">1080p FHD</span>}
                {videoInfo.hasSubtitles && <span className="chip chip-green">Субтитры</span>}
                <span className="chip chip-dark">MP4 / MKV / WAV</span>
              </div>

              {/* Presets Selection */}
              <div className="presets-container">
                <div className="presets-label">
                  <Layers size={15} />
                  <span>Пресет для скачивания:</span>
                </div>
                
                <div className="presets-grid">
                  <button
                    className={`preset-btn ${preset === '1080p' ? 'active' : ''}`}
                    onClick={() => setPreset('1080p')}
                    disabled={isDownloading}
                  >
                    <Film size={16} />
                    <div className="preset-text">
                      <span className="preset-name">Full HD 1080p</span>
                      <span className="preset-desc">MP4 (H.264) для монтажа</span>
                    </div>
                  </button>

                  <button
                    className={`preset-btn ${preset === '4k' ? 'active' : ''}`}
                    onClick={() => setPreset('4k')}
                    disabled={isDownloading}
                  >
                    <Sparkles size={16} />
                    <div className="preset-text">
                      <span className="preset-name">4K / Best Video</span>
                      <span className="preset-desc">Максимальное качество</span>
                    </div>
                  </button>

                  <button
                    className={`preset-btn ${preset === 'audio-wav' ? 'active' : ''}`}
                    onClick={() => setPreset('audio-wav')}
                    disabled={isDownloading}
                  >
                    <Music size={16} />
                    <div className="preset-text">
                      <span className="preset-name">WAV Audio</span>
                      <span className="preset-desc">Чистый звук без сжатия</span>
                    </div>
                  </button>

                  <button
                    className={`preset-btn ${preset === 'audio-mp3' ? 'active' : ''}`}
                    onClick={() => setPreset('audio-mp3')}
                    disabled={isDownloading}
                  >
                    <Music size={16} />
                    <div className="preset-text">
                      <span className="preset-name">MP3 320 kbps</span>
                      <span className="preset-desc">Музыка и сэмплы</span>
                    </div>
                  </button>
                </div>

                {/* Custom Resolution Option */}
                {videoInfo.availableHeights && videoInfo.availableHeights.length > 0 && (
                  <div className="custom-res-row">
                    <label className="custom-res-label">
                      <input 
                        type="radio" 
                        name="preset" 
                        checked={preset === 'custom'} 
                        onChange={() => setPreset('custom')} 
                      />
                      <span>Выбрать другое разрешение:</span>
                    </label>
                    <select
                      value={customHeight}
                      onChange={(e) => { setCustomHeight(e.target.value); setPreset('custom'); }}
                      disabled={isDownloading}
                      className="res-select"
                    >
                      {videoInfo.availableHeights.map(h => (
                        <option key={h} value={h}>{h}p {h >= 2160 ? '(4K)' : h >= 1440 ? '(2K)' : h >= 1080 ? '(FHD)' : '(HD)'}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Subtitles Option */}
                <div className="subtitles-box">
                  <label className="subtitles-checkbox-label">
                    <input 
                      type="checkbox" 
                      checked={downloadSubs}
                      onChange={(e) => setDownloadSubs(e.target.checked)}
                      disabled={isDownloading}
                      className="subtitles-checkbox"
                    />
                    <FileText size={16} className="subtitles-icon" />
                    <span>Скачать субтитры отдельным файлом (.SRT)</span>
                  </label>

                  {downloadSubs && (
                    <select 
                      value={subLang}
                      onChange={(e) => setSubLang(e.target.value)}
                      disabled={isDownloading}
                      className="sub-lang-select"
                    >
                      <option value="ru,en">Русские + Английские (авто)</option>
                      <option value="ru">Только русский (ru)</option>
                      <option value="en">Только английский (en)</option>
                      <option value="all">Все доступные языки</option>
                    </select>
                  )}
                </div>
              </div>

              {/* Destination Folder Bar */}
              <div className="folder-row">
                <div className="folder-info" title={saveDir || 'Папка: Загрузки (по умолчанию)'}>
                  <HardDrive size={16} className="folder-icon" />
                  <span className="folder-path">
                    {saveDir ? `Папка: ${saveDir}` : 'Сохранение в: Папка "Загрузки"'}
                  </span>
                </div>
                <button className="btn-folder" onClick={handleSelectFolder} disabled={isDownloading}>
                  <Folder size={15} />
                  <span>Выбрать папку</span>
                </button>
              </div>

              {/* Download Action / Progress Section */}
              <div className="action-area">
                {!isDownloading && !downloadSuccess && (
                  <button className="btn-download" onClick={handleStartDownload}>
                    <Download size={22} />
                    <span>Скачать видео</span>
                  </button>
                )}

                {/* Downloading State */}
                {isDownloading && (
                  <div className="progress-card">
                    <div className="progress-top">
                      <span className="progress-stage">
                        {progress?.stage === 'merging' ? '⚙️ Склейка видео + аудио (FFmpeg)...' : '⚡ Скачивание потоков...'}
                      </span>
                      <span className="progress-percent">
                        {progress?.percent ? `${progress.percent}%` : '0%'}
                      </span>
                    </div>

                    <div className="progress-bar-bg">
                      <div 
                        className="progress-bar-fill" 
                        style={{ width: `${progress?.percent || 5}%` }}
                      ></div>
                    </div>

                    <div className="progress-metrics">
                      <span>Скорость: <strong>{progress?.speed || '---'}</strong></span>
                      <span>Осталось: <strong>{progress?.eta || '---'}</strong></span>
                      <span>Размер: <strong>{progress?.totalSize || '---'}</strong></span>
                      
                      <button className="btn-cancel" onClick={handleCancelDownload}>
                        Отмена
                      </button>
                    </div>
                  </div>
                )}

                {/* Success State */}
                {downloadSuccess && (
                  <div className="success-banner animate-fade-in">
                    <div className="success-header">
                      <CheckCircle size={24} className="success-icon" />
                      <div>
                        <strong>Файл успешно сохранён!</strong>
                        <p>Видео собрано в выбранном качестве и готово к использованию.</p>
                      </div>
                    </div>

                    <div className="success-actions">
                      <button 
                        className="btn btn-primary"
                        onClick={() => handleOpenFile(downloadSuccess.downloadedFilePath || downloadSuccess.saveDir)}
                      >
                        <FolderOpen size={18} />
                        <span>Показать файл в проводнике</span>
                      </button>
                      
                      <button 
                        className="btn btn-secondary" 
                        onClick={() => { setDownloadSuccess(null); setUrl(''); setVideoInfo(null); }}
                      >
                        <span>Скачать ещё</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Recent History / Quick Open */}
        {history.length > 0 && (
          <section className="history-section glass-panel">
            <div className="history-title">
              <Film size={16} />
              <span>Недавно скачанные файлы ({history.length})</span>
            </div>
            <div className="history-list">
              {history.map((item) => (
                <div key={item.id} className="history-item">
                  <div className="history-info">
                    <span className="history-name">{item.title}</span>
                    <span className="history-badge">{item.preset}</span>
                    <span className="history-time">{item.time}</span>
                  </div>
                  <button 
                    className="btn-history-open" 
                    onClick={() => handleOpenFile(item.filePath)}
                    title="Показать в проводнике"
                  >
                    <FolderOpen size={16} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Settings Modal */}
      {showSettings && (
        <div className="modal-overlay" onClick={() => setShowSettings(false)}>
          <div className="modal-content glass-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-row">
                <Sliders size={20} className="modal-icon" />
                <h2>Настройки приложения</h2>
              </div>
              <button className="btn-close-modal" onClick={() => setShowSettings(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              {/* Engine Auto-Update Section */}
              <div className="settings-section">
                <div className="settings-section-title">
                  <Cpu size={16} />
                  <span>Движок загрузки (yt-dlp Core)</span>
                </div>

                <div className="engine-card">
                  <div className="engine-info">
                    <span className="engine-label">Версия ядра:</span>
                    <span className="engine-ver-badge">{engineVersion || 'Проверка...'}</span>
                  </div>

                  <button 
                    className="btn btn-secondary btn-update-engine" 
                    onClick={handleUpdateEngine}
                    disabled={updatingEngine}
                  >
                    <RefreshCw className={updatingEngine ? 'spin' : ''} size={15} />
                    <span>{updatingEngine ? `Обновление (${engineProgress || 0}%)...` : 'Обновить ядро yt-dlp'}</span>
                  </button>
                </div>

                {engineMessage && (
                  <div className="engine-msg-box animate-fade-in">
                    <CheckCircle size={15} />
                    <span>{engineMessage}</span>
                  </div>
                )}
              </div>

              {/* Font Selection Section */}
              <div className="settings-section">
                <div className="settings-section-title">
                  <Type size={16} />
                  <span>Шрифт интерфейса</span>
                </div>

                <div className="fonts-grid">
                  {AVAILABLE_FONTS.map((font) => (
                    <button
                      key={font.id}
                      className={`font-card ${selectedFont === font.id ? 'active' : ''}`}
                      onClick={() => setSelectedFont(font.id)}
                      style={{ fontFamily: font.family }}
                    >
                      <div className="font-card-title">{font.name}</div>
                      <div className="font-card-subtitle">{font.subtitle}</div>
                      <div className="font-preview-sample">Aa Bb Вв 123 (4K FHD)</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Background Selection Section */}
              <div className="settings-section">
                <div className="settings-section-title">
                  <ImageIcon size={16} />
                  <span>Задний фон приложения (из папки background)</span>
                </div>

                <div className="bg-gallery-grid">
                  {/* Default / No Image */}
                  <div 
                    className={`bg-thumb-card ${selectedBg === 'default' ? 'active' : ''}`}
                    onClick={() => setSelectedBg('default')}
                  >
                    <div className="bg-thumb-preview default-bg-preview">
                      <span>Тёмный</span>
                    </div>
                    <span className="bg-thumb-name">По умолчанию</span>
                  </div>

                  {/* Images from background/ */}
                  {backgroundsList.map((bg) => (
                    <div 
                      key={bg.name}
                      className={`bg-thumb-card ${selectedBg === bg.name ? 'active' : ''}`}
                      onClick={() => setSelectedBg(bg.name)}
                    >
                      <div className="bg-thumb-preview image-preview-stub">
                        <ImageIcon size={20} />
                      </div>
                      <span className="bg-thumb-name" title={bg.displayName}>
                        {bg.displayName.length > 18 ? bg.displayName.slice(0, 15) + '...' : bg.displayName}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Adjustments Slider (if image is selected) */}
              {selectedBg !== 'default' && (
                <div className="settings-section">
                  <div className="settings-section-title">
                    <Sliders size={16} />
                    <span>Затемнение фона ({Math.round(bgOpacity * 100)}%)</span>
                  </div>
                  <input 
                    type="range" 
                    min="0.2" 
                    max="0.95" 
                    step="0.05"
                    value={bgOpacity}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setBgOpacity(val);
                      localStorage.setItem('yt_downloader_bg_opacity', val.toString());
                    }}
                    className="settings-slider"
                  />

                  <div className="settings-section-title" style={{ marginTop: '14px' }}>
                    <Sliders size={16} />
                    <span>Размытие фона ({bgBlur}px)</span>
                  </div>
                  <input 
                    type="range" 
                    min="0" 
                    max="15" 
                    step="1"
                    value={bgBlur}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setBgBlur(val);
                      localStorage.setItem('yt_downloader_bg_blur', val.toString());
                    }}
                    className="settings-slider"
                  />
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-primary" onClick={() => setShowSettings(false)}>
                Применить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
