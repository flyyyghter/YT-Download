import React, { useState, useEffect, useRef } from 'react';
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
  Scissors, 
  Edit3, 
  Volume2, 
  VolumeX, 
  Move, 
  Check, 
  Zap, 
  Radio, 
  Tv, 
  Video, 
  ArrowRight,
  Sparkle,
  Image as ImageIcon 
} from 'lucide-react';
import logoImg from './assets/logo.png';

const AVAILABLE_FONTS = [
  { id: 'Open Sans', name: 'Open Sans', subtitle: 'По умолчанию / Чистый гротеск', family: "'Open Sans', sans-serif" },
  { id: 'Oswald', name: 'Oswald', subtitle: 'Узкий / Кинематографичный', family: "'Oswald', sans-serif" },
  { id: 'Cormorant Garamond', name: 'Cormorant Garamond', subtitle: 'Антиква / Элегантный', family: "'Cormorant Garamond', serif" },
  { id: 'Changa One', name: 'Changa One', subtitle: 'Массивный / Акцентный', family: "'Changa One', display" },
  { id: 'Tiny5', name: 'Tiny5', subtitle: 'Пиксельный / Ретро 8-бит', family: "'Tiny5', sans-serif" }
];

const APP_MODES = [
  {
    id: 'download',
    name: 'Download',
    icon: Download
  },
  {
    id: 'shortscut',
    name: 'ShortsCut',
    icon: Scissors
  }
];

const PLATFORMS = [
  {
    id: 'youtube',
    name: 'YouTube',
    accent: '#FF2A54',
    accentGlow: 'rgba(255, 42, 84, 0.35)',
    placeholder: 'Вставьте ссылку на YouTube (видео, Shorts, плейлист)...',
    icon: (props) => <Video {...props} />
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    accent: '#00F2FE',
    accentGlow: 'rgba(0, 242, 254, 0.35)',
    placeholder: 'Вставьте ссылку на TikTok (скачивание БЕЗ водяного знака)...',
    icon: (props) => <Music {...props} />
  },
  {
    id: 'twitch',
    name: 'Twitch',
    accent: '#9146FF',
    accentGlow: 'rgba(145, 70, 255, 0.35)',
    placeholder: 'Вставьте ссылку на Twitch (клип, запись стрима VOD)...',
    icon: (props) => <Tv {...props} />
  },
  {
    id: 'soundcloud',
    name: 'SoundCloud',
    accent: '#FF5500',
    accentGlow: 'rgba(255, 85, 0, 0.35)',
    placeholder: 'Вставьте ссылку на SoundCloud (трек, сэмпл, плейлист)...',
    icon: (props) => <Radio {...props} />
  }
];

// Audio Notification Chime via Web Audio API
function playSuccessSound() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    osc1.frequency.exponentialRampToValueAtTime(880, now + 0.12);
    gain1.gain.setValueAtTime(0.22, now);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.55);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(1174.66, now + 0.08);
    gain2.gain.setValueAtTime(0.18, now + 0.08);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.7);
  } catch (e) {}
}

export default function App() {
  // First Run Onboarding State (Step 1: 'welcome' -> Step 2: 'customize' -> 'done')
  const [onboardingStep, setOnboardingStep] = useState(() => {
    const completed = localStorage.getItem('omniclip_onboarding_done');
    return completed === 'true' ? 'done' : 'welcome';
  });
  const [onboardingFading, setOnboardingFading] = useState(false);

  // App Mode ('download' | 'shortscut')
  const [appMode, setAppMode] = useState('download');

  // Active Platform (auto-detected or fallback)
  const [activePlatform, setActivePlatform] = useState('youtube');

  const [url, setUrl] = useState('');
  const [loadingInfo, setLoadingInfo] = useState(false);
  const [videoInfo, setVideoInfo] = useState(null);
  const [error, setError] = useState(null);
  
  // Settings & Presets
  const [preset, setPreset] = useState('1080p');
  const [customHeight, setCustomHeight] = useState('1080');
  const [saveDir, setSaveDir] = useState('');
  const [downloadSubs, setDownloadSubs] = useState(false);
  const [subLang, setSubLang] = useState('ru,en');

  // Time Trimming
  const [trimEnabled, setTrimEnabled] = useState(false);
  const [trimStart, setTrimStart] = useState('00:00');
  const [trimEnd, setTrimEnd] = useState('');

  // Custom Editable Filename
  const [customTitle, setCustomTitle] = useState('');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  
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

  // Appearance & Preferences State
  const [showSettings, setShowSettings] = useState(false);
  const [selectedFont, setSelectedFont] = useState(() => localStorage.getItem('yt_downloader_font') || 'Open Sans');
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('yt_downloader_sound') !== 'false');
  const [autoPaste, setAutoPaste] = useState(() => localStorage.getItem('yt_downloader_autopaste') !== 'false');
  const [backgroundsList, setBackgroundsList] = useState([]);
  const [selectedBg, setSelectedBg] = useState(() => localStorage.getItem('yt_downloader_bg') || 'default');
  const [bgThumbnails, setBgThumbnails] = useState({});
  const [bgDataUrl, setBgDataUrl] = useState(null);
  const [bgOpacity, setBgOpacity] = useState(() => parseFloat(localStorage.getItem('yt_downloader_bg_opacity') || '0.75'));
  const [bgBlur, setBgBlur] = useState(() => parseInt(localStorage.getItem('yt_downloader_bg_blur') || '2', 10));

  const lastClipboardUrl = useRef('');

  // Onboarding Step 1 -> Step 2
  const handleGoToCustomize = () => {
    setOnboardingFading(true);
    setTimeout(() => {
      setOnboardingStep('customize');
      setOnboardingFading(false);
    }, 280);
  };

  // Onboarding Step 2 -> Done
  const handleFinishOnboarding = () => {
    setOnboardingFading(true);
    localStorage.setItem('omniclip_onboarding_done', 'true');
    setTimeout(() => {
      setOnboardingStep('done');
      setOnboardingFading(false);
    }, 450);
  };

  // Dynamic Font Application
  useEffect(() => {
    const fontObj = AVAILABLE_FONTS.find(f => f.id === selectedFont) || AVAILABLE_FONTS[0];
    document.documentElement.style.setProperty('--font-main', fontObj.family);
    localStorage.setItem('yt_downloader_font', selectedFont);
  }, [selectedFont]);

  // Auto-detect platform from URL string
  function detectPlatformFromUrl(rawUrl) {
    const low = rawUrl.toLowerCase();
    if (low.includes('tiktok.com')) return 'tiktok';
    if (low.includes('twitch.tv')) return 'twitch';
    if (low.includes('soundcloud.com')) return 'soundcloud';
    if (low.includes('youtube.com') || low.includes('youtu.be')) return 'youtube';
    return activePlatform;
  }

  // Auto-Paste on Window Focus
  useEffect(() => {
    const handleWindowFocus = async () => {
      if (!autoPaste || isDownloading || onboardingStep !== 'done') return;
      if (window.electronAPI) {
        try {
          const text = await window.electronAPI.readClipboard();
          if (text) {
            const detected = detectPlatformFromUrl(text);
            const isSupported = text.includes('youtube.com/') || text.includes('youtu.be/') || 
                                text.includes('tiktok.com/') || text.includes('twitch.tv/') || 
                                text.includes('soundcloud.com/');
            
            if (isSupported && text !== lastClipboardUrl.current && text !== url) {
              lastClipboardUrl.current = text;
              setUrl(text);
              setActivePlatform(detected);
              fetchVideoMetadata(text, detected);
            }
          }
        } catch (e) {}
      }
    };

    window.addEventListener('focus', handleWindowFocus);
    return () => window.removeEventListener('focus', handleWindowFocus);
  }, [autoPaste, isDownloading, url, activePlatform, onboardingStep]);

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
        
        if (soundEnabled) {
          playSuccessSound();
        }

        if (videoInfo) {
          setHistory(prev => [
            {
              id: Date.now(),
              title: customTitle || videoInfo.title,
              platform: videoInfo.platform || activePlatform,
              preset: trimEnabled ? `${preset} (Фрагмент)` : preset,
              filePath: data.downloadedFilePath,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            },
            ...prev.slice(0, 19)
          ]);
        }
      });

      const unsubError = window.electronAPI.onDownloadError((err) => {
        setIsDownloading(false);
        setError(err.message || 'Ошибка скачивания');
        setProgress(null);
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
  }, [videoInfo, preset, customTitle, trimEnabled, soundEnabled, activePlatform]);

  // Handle Background Image Data
  useEffect(() => {
    if (selectedBg === 'default') {
      setBgDataUrl(null);
      localStorage.setItem('yt_downloader_bg', 'default');
      return;
    }
    if (bgThumbnails[selectedBg]) {
      setBgDataUrl(bgThumbnails[selectedBg]);
      localStorage.setItem('yt_downloader_bg', selectedBg);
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
  }, [selectedBg, bgThumbnails]);

  async function loadBackgroundsList() {
    if (window.electronAPI) {
      const list = await window.electronAPI.getBackgrounds();
      setBackgroundsList(list);
      
      const thumbsMap = {};
      for (const bg of list) {
        try {
          const data = await window.electronAPI.getBackgroundImageData(bg.name);
          if (data) {
            thumbsMap[bg.name] = data;
          }
        } catch (e) {}
      }
      setBgThumbnails(thumbsMap);
      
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
    } catch (err) {}
  }

  async function autoInstallBinaries() {
    if (!window.electronAPI) return;
    setInstallingBins(true);
    try {
      const status = await window.electronAPI.installBinaries();
      setBinStatus(status);
    } catch (err) {
      setError('Не удалось загрузить модули yt-dlp/ffmpeg. Проверьте интернет.');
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
        lastClipboardUrl.current = text;
        const detected = detectPlatformFromUrl(text);
        setActivePlatform(detected);
        fetchVideoMetadata(text, detected);
      }
    }
  }

  // Fetch video/audio metadata
  async function fetchVideoMetadata(targetUrl = url, platform = activePlatform) {
    const cleanUrl = targetUrl.trim();
    if (!cleanUrl) {
      setError('Пожалуйста, вставьте ссылку');
      return;
    }

    setLoadingInfo(true);
    setError(null);
    setDownloadSuccess(null);

    try {
      if (window.electronAPI) {
        const info = await window.electronAPI.getVideoInfo(cleanUrl);
        setVideoInfo(info);
        setCustomTitle(info.title || '');
        setIsEditingTitle(false);
        setTrimEnabled(false);
        setTrimStart('00:00');
        setTrimEnd(info.durationString || '');

        if (info.platform) {
          setActivePlatform(info.platform);
        }

        // Auto select best preset based on platform
        if (info.platform === 'soundcloud') {
          setPreset('audio-wav');
        } else if (info.has1080p) {
          setPreset('1080p');
        } else if (info.has4k) {
          setPreset('4k');
        } else {
          setPreset('best');
        }
      }
    } catch (err) {
      setError(err.message || 'Ошибка загрузки информации о медиафайле');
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
          subLangs: subLang,
          customTitle: customTitle.trim() || videoInfo.title,
          timeRange: {
            enabled: trimEnabled,
            start: trimStart,
            end: trimEnd
          }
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

  // Drag-and-drop file to external apps (Premiere/DaVinci/Explorer)
  function handleDragStart(e, filePath) {
    e.preventDefault();
    if (window.electronAPI && filePath) {
      window.electronAPI.startDrag(filePath);
    }
  }

  // Mode & Platform Config
  const activeModeIndex = APP_MODES.findIndex(m => m.id === appMode);
  const currentPlatformObj = PLATFORMS.find(p => p.id === activePlatform) || PLATFORMS[0];

  // Background style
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

      {/* First Run Onboarding (Step 1: Welcome -> Step 2: Customize -> Done) */}
      {onboardingStep !== 'done' && (
        <div className={`welcome-intro-screen ${onboardingFading ? 'intro-fade-out' : ''}`}>
          {onboardingStep === 'welcome' && (
            <div className="welcome-intro-card glass-panel animate-fade-in">
              <div className="welcome-logo-wrapper">
                <img src={logoImg} alt="OmniClip" className="welcome-logo-img" />
              </div>

              <h1 className="welcome-title">Привет! Давайте начнем</h1>
              <p className="welcome-subtitle">
                Универсальный загрузчик медиа с <strong>YouTube</strong>, <strong>TikTok</strong>, <strong>Twitch</strong> и <strong>SoundCloud</strong>
              </p>

              <div className="welcome-pills-preview">
                <span className="welcome-pill-tag">🔴 YouTube 4K</span>
                <span className="welcome-pill-tag">🩵 TikTok (Clean)</span>
                <span className="welcome-pill-tag">🟣 Twitch 60 FPS</span>
                <span className="welcome-pill-tag">🟠 SoundCloud WAV</span>
              </div>

              <button className="btn-welcome-start" onClick={handleGoToCustomize}>
                <span>Настроить стиль</span>
                <ArrowRight size={18} />
              </button>
            </div>
          )}

          {onboardingStep === 'customize' && (
            <div className="welcome-customize-card glass-panel animate-fade-in">
              <div className="customize-header">
                <div className="step-badge">Шаг 2 из 2</div>
                <h2 className="customize-title">Персонализация стиля</h2>
                <p className="customize-subtitle">Выберите шрифт и задний фон, который подходит вам</p>
              </div>

              {/* Font Chooser */}
              <div className="customize-section">
                <div className="customize-section-title">
                  <Type size={15} />
                  <span>Шрифт интерфейса</span>
                </div>
                <div className="customize-fonts-grid">
                  {AVAILABLE_FONTS.map((font) => (
                    <button
                      key={font.id}
                      className={`customize-font-card ${selectedFont === font.id ? 'active' : ''}`}
                      onClick={() => setSelectedFont(font.id)}
                      style={{ fontFamily: font.family }}
                    >
                      <span className="c-font-name">{font.name}</span>
                      <span className="c-font-sample">Aa 123</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Background Chooser */}
              <div className="customize-section">
                <div className="customize-section-title">
                  <ImageIcon size={15} />
                  <span>Задний фон приложения</span>
                </div>
                <div className="customize-bg-grid">
                  <div 
                    className={`customize-bg-thumb ${selectedBg === 'default' ? 'active' : ''}`}
                    onClick={() => setSelectedBg('default')}
                  >
                    <div className="c-bg-preview default-bg">Тёмный</div>
                    <span className="c-bg-name">По умолчанию</span>
                  </div>
                  {backgroundsList.map((bg) => (
                    <div 
                      key={bg.name}
                      className={`customize-bg-thumb ${selectedBg === bg.name ? 'active' : ''}`}
                      onClick={() => setSelectedBg(bg.name)}
                    >
                      <div className="c-bg-preview">
                        {bgThumbnails[bg.name] ? (
                          <img src={bgThumbnails[bg.name]} alt={bg.displayName} className="c-bg-thumb-img" />
                        ) : (
                          <ImageIcon size={16} />
                        )}
                      </div>
                      <span className="c-bg-name" title={bg.displayName}>{bg.displayName}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Adjustments (Opacity & Blur) if Background Image Selected */}
              {selectedBg !== 'default' && (
                <div className="customize-adjustments-box animate-fade-in">
                  <div className="customize-slider-group">
                    <div className="customize-section-title">
                      <Sliders size={13} />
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
                  </div>

                  <div className="customize-slider-group">
                    <div className="customize-section-title">
                      <Sliders size={13} />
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
                </div>
              )}

              <button className="btn-welcome-finish" onClick={handleFinishOnboarding}>
                <Check size={18} />
                <span>Завершить и открыть OmniClip</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Top Navbar */}
      <header className="app-header">
        <div className="header-left">
          <img src={logoImg} alt="OmniClip" className="app-logo-img" />
          <div>
            <h1 className="app-title">OmniClip</h1>
          </div>
        </div>

        <div className="header-right">
          <button 
            className="btn-settings" 
            onClick={() => setShowSettings(true)}
            title="Настройки оформления и движка"
          >
            <Settings size={16} />
            <span>Настройки</span>
          </button>
        </div>
      </header>

      {/* Installing Banner */}
      {installingBins && (
        <div className="install-banner">
          <RefreshCw className="spin" size={16} />
          <div>
            <strong>Первоначальная настройка:</strong> {installProgress || 'Загрузка необходимых компонентов...'}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="app-main">
        {/* Mode Switcher: Download vs ShortsCut */}
        <section className="platform-switcher-container">
          <div className="pill-toggle-wrapper mode-pill-wrapper">
            {/* Smooth Sliding Capsule Indicator */}
            <div 
              className="pill-slider-indicator"
              style={{
                width: `calc(100% / ${APP_MODES.length})`,
                transform: `translateX(${activeModeIndex * 100}%)`
              }}
            />

            {APP_MODES.map((mode) => {
              const Icon = mode.icon;
              const isActive = appMode === mode.id;
              return (
                <button
                  key={mode.id}
                  className={`pill-toggle-btn ${isActive ? 'active' : ''}`}
                  onClick={() => setAppMode(mode.id)}
                >
                  <Icon size={16} className="pill-icon" />
                  <span className="pill-label">{mode.name}</span>
                  {mode.id === 'shortscut' && <span className="mode-pill-badge">BETA</span>}
                </button>
              );
            })}
          </div>
        </section>

        {/* MODE 1: DOWNLOAD */}
        {appMode === 'download' && (
          <>
            {/* Input Bar */}
            <section className="input-section glass-panel animate-fade-in">
              <div className="supported-platforms-bar">
                <span className="supported-title">Поддерживаются 4 площадки:</span>
                <div className="supported-chips">
                  <span className={`platform-chip ${activePlatform === 'youtube' && videoInfo ? 'active-chip' : ''}`}>
                    <Video size={13} /> YouTube
                  </span>
                  <span className={`platform-chip ${activePlatform === 'tiktok' && videoInfo ? 'active-chip' : ''}`}>
                    <Music size={13} /> TikTok
                  </span>
                  <span className={`platform-chip ${activePlatform === 'twitch' && videoInfo ? 'active-chip' : ''}`}>
                    <Tv size={13} /> Twitch
                  </span>
                  <span className={`platform-chip ${activePlatform === 'soundcloud' && videoInfo ? 'active-chip' : ''}`}>
                    <Radio size={13} /> SoundCloud
                  </span>
                </div>
              </div>

              <div className="input-row">
                <div className="input-wrapper">
                  <input
                    type="text"
                    placeholder="Вставьте ссылку (YouTube, TikTok, Twitch, SoundCloud)..."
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
                  <Clipboard size={16} />
                  <span>Вставить</span>
                </button>

                <button 
                  className="btn btn-primary" 
                  onClick={() => fetchVideoMetadata()} 
                  disabled={loadingInfo || isDownloading || !url.trim()}
                >
                  {loadingInfo ? (
                    <>
                      <RefreshCw className="spin" size={16} />
                      <span>Поиск...</span>
                    </>
                  ) : (
                    <>
                      <Play size={16} />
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

        {/* Video / Audio Card Preview */}
        {videoInfo && (
          <section className="video-card glass-panel animate-fade-in">
            <div className={`video-thumb-container ${videoInfo.isVertical ? 'vertical-thumb' : ''}`}>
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
              {/* Editable Filename */}
              <div className="title-edit-container">
                {isEditingTitle ? (
                  <div className="title-input-row">
                    <input
                      type="text"
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && setIsEditingTitle(false)}
                      className="title-edit-input"
                      placeholder="Имя файла..."
                      autoFocus
                    />
                    <button 
                      className="btn-title-save" 
                      onClick={() => setIsEditingTitle(false)}
                      title="Сохранить имя"
                    >
                      <Check size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="title-display-row">
                    <h2 className="video-title" title="Нажмите на карандаш, чтобы переименовать файл">
                      {customTitle || videoInfo.title}
                    </h2>
                    <button 
                      className="btn-title-edit" 
                      onClick={() => setIsEditingTitle(true)}
                      title="Изменить имя файла перед скачиванием"
                    >
                      <Edit3 size={15} />
                    </button>
                  </div>
                )}
              </div>

              <div className="video-meta">
                <span className="uploader-name">👤 {videoInfo.uploader}</span>
                
                {/* Platform Badge */}
                <span className={`chip chip-platform tag-${videoInfo.platform || activePlatform}`}>
                  {videoInfo.platform === 'soundcloud' ? '🟠 SoundCloud' :
                   videoInfo.platform === 'tiktok' ? '🩵 TikTok (Clean)' :
                   videoInfo.platform === 'twitch' ? '🟣 Twitch' : '🔴 YouTube'}
                </span>

                {videoInfo.has4k && <span className="chip chip-gold">4K UHD</span>}
                {videoInfo.has1080p && <span className="chip chip-blue">1080p FHD</span>}
                {videoInfo.hasSubtitles && <span className="chip chip-green">Субтитры</span>}
              </div>

              {/* Presets Selection */}
              <div className="presets-container">
                <div className="presets-label">
                  <Layers size={15} />
                  <span>Пресет для скачивания:</span>
                </div>
                
                <div className="presets-grid">
                  {/* Presets for Audio Only (SoundCloud) vs Video Platforms */}
                  {videoInfo.platform === 'soundcloud' ? (
                    <>
                      <button
                        className={`preset-btn ${preset === 'audio-wav' ? 'active' : ''}`}
                        onClick={() => setPreset('audio-wav')}
                        disabled={isDownloading}
                      >
                        <Music size={16} />
                        <div className="preset-text">
                          <span className="preset-name">WAV Audio (Lossless)</span>
                          <span className="preset-desc">Студийное качество без сжатия</span>
                        </div>
                      </button>

                      <button
                        className={`preset-btn ${preset === 'audio-mp3' ? 'active' : ''}`}
                        onClick={() => setPreset('audio-mp3')}
                        disabled={isDownloading}
                      >
                        <Music size={16} />
                        <div className="preset-text">
                          <span className="preset-name">MP3 320 kbps (HQ)</span>
                          <span className="preset-desc">С официальной обложкой</span>
                        </div>
                      </button>
                    </>
                  ) : (
                    <>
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
                          <span className="preset-name">{videoInfo.platform === 'tiktok' ? 'Max Video HD' : '4K / Best Video'}</span>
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
                    </>
                  )}
                </div>

                {/* Custom Resolution Option (for video) */}
                {videoInfo.platform !== 'soundcloud' && videoInfo.availableHeights && videoInfo.availableHeights.length > 0 && (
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

                {/* Time Range Trimmer */}
                <div className="trim-box">
                  <div className="trim-header">
                    <label className="trim-checkbox-label">
                      <input 
                        type="checkbox" 
                        checked={trimEnabled}
                        onChange={(e) => setTrimEnabled(e.target.checked)}
                        disabled={isDownloading}
                        className="trim-checkbox"
                      />
                      <Scissors size={16} className="trim-icon" />
                      <span>Вырезать только фрагмент (Таймкоды)</span>
                    </label>

                    {trimEnabled && (
                      <span className="trim-badge">⚡ Скачивание за секунды</span>
                    )}
                  </div>

                  {trimEnabled && (
                    <div className="trim-inputs-row animate-fade-in">
                      <div className="trim-field">
                        <label>От (Start):</label>
                        <input 
                          type="text" 
                          value={trimStart} 
                          onChange={(e) => setTrimStart(e.target.value)}
                          placeholder="00:00"
                          className="trim-input"
                          disabled={isDownloading}
                        />
                      </div>

                      <div className="trim-field">
                        <label>До (End):</label>
                        <input 
                          type="text" 
                          value={trimEnd} 
                          onChange={(e) => setTrimEnd(e.target.value)}
                          placeholder={videoInfo.durationString || "00:30"}
                          className="trim-input"
                          disabled={isDownloading}
                        />
                      </div>

                      <button 
                        className="btn-trim-helper" 
                        onClick={() => { setTrimStart('00:00'); setTrimEnd('00:30'); }}
                        title="Выбрать первые 30 секунд"
                      >
                        Первые 30с
                      </button>
                    </div>
                  )}
                </div>

                {/* Subtitles Option (for YouTube/Twitch) */}
                {videoInfo.hasSubtitles && (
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
                )}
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
                  <button 
                    className="btn-download" 
                    onClick={handleStartDownload}
                    style={{
                      background: `linear-gradient(135deg, ${currentPlatformObj.accent} 0%, #1A2234 100%)`,
                      boxShadow: `0 6px 20px ${currentPlatformObj.accentGlow}`
                    }}
                  >
                    <Download size={22} />
                    <span>{trimEnabled ? 'Скачать фрагмент' : videoInfo.platform === 'soundcloud' ? 'Скачать трек' : 'Скачать медиа'}</span>
                  </button>
                )}

                {/* Downloading State */}
                {isDownloading && (
                  <div className="progress-card">
                    <div className="progress-top">
                      <span className="progress-stage">
                        {progress?.stage === 'merging' ? '⚙️ Склейка потоков (FFmpeg)...' : '⚡ Скачивание медиа...'}
                      </span>
                      <span className="progress-percent">
                        {progress?.percent ? `${progress.percent}%` : '0%'}
                      </span>
                    </div>

                    <div className="progress-bar-bg">
                      <div 
                        className="progress-bar-fill" 
                        style={{ 
                          width: `${progress?.percent || 5}%`,
                          background: `linear-gradient(90deg, ${currentPlatformObj.accent}, #00E5FF)`
                        }}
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

                {/* Success State with Drag-out */}
                {downloadSuccess && (
                  <div className="success-banner animate-fade-in">
                    <div className="success-header">
                      <CheckCircle size={24} className="success-icon" />
                      <div>
                        <strong>Медиафайл успешно сохранён!</strong>
                        <p>Готово к работе в монтажке или прослушиванию.</p>
                      </div>
                    </div>

                    {/* Drag-and-drop Card */}
                    <div 
                      className="drag-out-card"
                      draggable="true"
                      onDragStart={(e) => handleDragStart(e, downloadSuccess.downloadedFilePath)}
                      title="Зажмите и перетащите файл прямо на таймлайн Premiere Pro, DaVinci или в папку"
                    >
                      <Move size={18} className="drag-icon" />
                      <span>Зажмите и перетащите в видеоредактор (Drag-to-Timeline)</span>
                    </div>

                    <div className="success-actions">
                      <button 
                        className="btn btn-primary"
                        onClick={() => handleOpenFile(downloadSuccess.downloadedFilePath || downloadSuccess.saveDir)}
                      >
                        <FolderOpen size={18} />
                        <span>Показать в проводнике</span>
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
                <div 
                  key={item.id} 
                  className="history-item"
                  draggable="true"
                  onDragStart={(e) => handleDragStart(e, item.filePath)}
                  title="Зажмите для перетаскивания в монтажную программу"
                >
                  <div className="history-info">
                    <Move size={14} className="history-drag-hint" />
                    <span className="history-name">{item.title}</span>
                    <span className={`history-badge tag-${item.platform || 'youtube'}`}>{item.platform || 'YT'}</span>
                    <span className="history-preset">{item.preset}</span>
                    <span className="history-time">{item.time || item.timestamp}</span>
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
          </>
        )}

        {/* MODE 2: SHORTSCUT (Studio Placeholder) */}
        {appMode === 'shortscut' && (
          <section className="shortscut-studio-card glass-panel animate-fade-in">
            <div className="shortscut-badge-row">
              <span className="shortscut-chip">
                <Sparkles size={13} className="sparkle-icon" />
                <span>ShortsCut Studio • Скоро</span>
              </span>
            </div>

            <div className="shortscut-hero">
              <div className="shortscut-icon-halo">
                <Scissors size={38} className="shortscut-main-icon" />
              </div>
              <h2 className="shortscut-title">Умная нарезка Shorts, Reels и Клипов</h2>
              <p className="shortscut-subtitle">
                Автоматическая и ручная нарезка длинных видео, подкастов и стримов в трендовые вертикальные ролики (9:16) для YouTube Shorts, TikTok и Reels.
              </p>
            </div>

            <div className="shortscut-features-grid">
              <div className="shortscut-feat-item">
                <div className="sf-icon-wrap"><Layers size={20} /></div>
                <div className="sf-text">
                  <strong>Smart Framing 9:16</strong>
                  <p>Интеллектуальное центрирование и удержание спикера в кадре</p>
                </div>
              </div>

              <div className="shortscut-feat-item">
                <div className="sf-icon-wrap"><Zap size={20} /></div>
                <div className="sf-text">
                  <strong>AI-хайлайты</strong>
                  <p>Авто-поиск самых ярких, смешных и эмоциональных моментов стрима</p>
                </div>
              </div>

              <div className="shortscut-feat-item">
                <div className="sf-icon-wrap"><Type size={20} /></div>
                <div className="sf-text">
                  <strong>Динамические субтитры</strong>
                  <p>Стильные субтитры с выделением ключевых фраз как у топ-блогеров</p>
                </div>
              </div>

              <div className="shortscut-feat-item">
                <div className="sf-icon-wrap"><FileVideo size={20} /></div>
                <div className="sf-text">
                  <strong>Экспорт 60 FPS</strong>
                  <p>Мгновенный экспорт в высоком битрейте без водяных знаков</p>
                </div>
              </div>
            </div>

            <div className="shortscut-footer-box">
              <div className="shortscut-dev-notice">
                <Sparkle size={15} />
                <span>Режим находится в активной разработке и появится в следующем обновлении</span>
              </div>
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
              {/* Features & Preferences Section */}
              <div className="settings-section">
                <div className="settings-section-title">
                  <Zap size={16} />
                  <span>Поведение и удобство</span>
                </div>

                <div className="settings-toggles-grid">
                  {/* Sound FX Toggle */}
                  <label className="toggle-setting-card">
                    <input 
                      type="checkbox" 
                      checked={soundEnabled}
                      onChange={(e) => {
                        setSoundEnabled(e.target.checked);
                        localStorage.setItem('yt_downloader_sound', e.target.checked.toString());
                      }}
                      className="setting-checkbox"
                    />
                    <div className="toggle-setting-text">
                      <div className="toggle-setting-title">
                        {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                        <span>Звуковой сигнал при завершении</span>
                      </div>
                      <span className="toggle-setting-desc">Приятный двухтональный колокольчик после скачивания</span>
                    </div>
                  </label>

                  {/* Auto-Paste Toggle */}
                  <label className="toggle-setting-card">
                    <input 
                      type="checkbox" 
                      checked={autoPaste}
                      onChange={(e) => {
                        setAutoPaste(e.target.checked);
                        localStorage.setItem('yt_downloader_autopaste', e.target.checked.toString());
                      }}
                      className="setting-checkbox"
                    />
                    <div className="toggle-setting-text">
                      <div className="toggle-setting-title">
                        <Clipboard size={16} />
                        <span>Авто-захват ссылки при открытии окна</span>
                      </div>
                      <span className="toggle-setting-desc">Автоматически подгружать видео из буфера обмена (Alt+Tab)</span>
                    </div>
                  </label>
                </div>
              </div>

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
                      <div className="bg-thumb-preview">
                        {bgThumbnails[bg.name] ? (
                          <img src={bgThumbnails[bg.name]} alt={bg.displayName} className="bg-thumb-img" />
                        ) : (
                          <ImageIcon size={20} />
                        )}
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
