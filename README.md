# YT Downloader

Ultra-fast desktop YouTube downloader optimized for video editors, content creators, and everyday use. Built with Electron, React, Vite, `yt-dlp`, and `FFmpeg`.

---

## ⚡ Features

- **1-Click Workflow:** Paste URL from clipboard & analyze instantly.
- **Editing Presets:**
  - **Full HD 1080p (MP4)** — H.264 video ready for Premiere Pro, DaVinci Resolve, CapCut.
  - **4K / Best Video** — Highest available quality with 60 FPS support.
  - **Studio Audio (WAV)** — Uncompressed audio for sound design and mixing.
  - **High Quality MP3 (320 kbps)** — Clean music & audio samples.
  - **Custom Resolution** — Choose any available stream (1440p, 1080p, 720p, 480p, etc.).
- **Zero Re-encoding Delay:** High-speed stream muxing via FFmpeg (`-c copy`) in seconds.
- **Bypass Throttling:** Direct Node.js V8 JS runtime integration (`--js-runtimes node`) for max download speeds.
- **Customizable Appearance:**
  - Dynamic font switcher (Open Sans, Oswald, Cormorant Garamond, Changa One, Tiny5).
  - Custom background wallpapers with adjustable dimming & blur.
- **1-Click Reveal in Explorer:** Drag downloaded files straight into your editor timeline.

---

## 📥 Installation

1. Go to the [**Releases**](https://github.com/flyyyghter/YT-Download/releases) tab.
2. Download either:
   - **`YT-Downloader-Portable-v1.1.exe`** — Portable version (no installation needed, run directly).
   - **`YT-Downloader-Setup-v1.1.exe`** — Windows installer with Desktop and Start Menu shortcuts.

---

## 🛠 For Developers

### Prerequisites
- Node.js (v18+)
- npm

### Quick Start
```bash
# Install dependencies
npm install

# Start in development mode
npm run dev

# Build Windows binaries (Portable & Setup EXE)
npm run build:win
```

---

full vibe coded with Gemini 3.7 Flash
