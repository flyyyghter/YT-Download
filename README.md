# OmniClip

Minimalist, ultra-fast desktop media downloader for **YouTube**, **TikTok**, **Twitch**, and **SoundCloud**. Engineered for video editors, content creators, and sound designers.

---

## ⚡ Features

- **Multi-Platform Support:**
  - 🔴 **YouTube** — 4K UHD, 1080p FHD, Shorts, and Subtitle extraction (`.SRT`).
  - 🩵 **TikTok** — Original HD video downloads **without watermarks**.
  - 🟣 **Twitch** — Full VOD streams and Clips in **1080p 60 FPS**.
  - 🟠 **SoundCloud** — Studio **WAV (Lossless)** and **MP3 320 kbps** with embedded album artwork.
- **Drag-to-Timeline:** Drag completed files directly into Adobe Premiere Pro, DaVinci Resolve, CapCut, or Telegram.
- **Time-Range Trimmer:** Download only the fragment you need (e.g. `01:15` – `01:45`) in seconds without downloading entire multi-hour videos.
- **Liquid Frosted Capsule Switcher:** Ultra-smooth frosted glass tab switcher.
- **Editable Filenames:** Quick rename before downloading to keep project files clean.
- **Smart Auto-Paste:** Automatically detects copied links on window focus (`Alt + Tab`).
- **Sound Feedback:** Subtle audio chime when downloads finish.
- **Built-in Core Updater:** Update `yt-dlp` directly inside Settings in 1 click.
- **Zero Re-encoding Delay:** Instant stream copy muxing via FFmpeg.
- **Minimalist Dark Aesthetic:** OLED charcoal theme, custom range sliders, dynamic fonts, and custom wallpaper support.

---

## 📥 Installation

1. Go to the [**Releases**](https://github.com/flyyyghter/YT-Download/releases) page.
2. Download either:
   - **`OmniClip-Portable.exe`** — Portable version (run directly, no installation needed).
   - **`OmniClip-Setup.exe`** — Windows installer with Desktop & Start Menu shortcuts.

---

## 🛠 For Developers

### Prerequisites
- Node.js (v18+)
- npm

### Quick Start
```bash
# Clone repository
git clone https://github.com/flyyyghter/YT-Download.git

# Install dependencies
npm install

# Start in development mode
npm run dev

# Build UI
npm run build:ui

# Package Windows binaries (Portable & Setup EXE)
npm run build:win
```

---

full vibe coded with Gemini 3.7 Flash
