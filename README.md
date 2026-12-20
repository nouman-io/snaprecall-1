<div align="center" id="top">

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/logo-full-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./public/logo-full-transparent.png" />
    <img src="./public/logo-full-transparent.png" alt="SnapRecall Logo" width="420" />
  </picture>
</p>

### Google Photos for Screenshots

**Find any screenshot in seconds — by text, visuals, or voice.**  
On-device **CLIP visual search**, **OCR**, automatic smart collections, and duplicate cleanup for **Web, PWA, and Android**. No forced cloud uploads.

<p align="center">
  <a href="https://snaprecall-pk.vercel.app">
    <img src="https://img.shields.io/badge/Live%20Demo-snaprecall--pk.vercel.app-0066FF?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" />
  </a>
  <img src="https://img.shields.io/badge/Privacy-100%25%20On--Device-059669?style=for-the-badge&logo=shield&logoColor=white" alt="100% On-Device" />
  <img src="https://img.shields.io/badge/Platform-Web%20%7C%20PWA%20%7C%20Android-0F172A?style=for-the-badge&logo=android&logoColor=white" alt="Web | PWA | Android" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5.6-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/Capacitor-Android-119EFF?style=flat-square&logo=capacitor&logoColor=white" alt="Capacitor Android" />
  <img src="https://img.shields.io/badge/IndexedDB-Dexie.js-1E293B?style=flat-square" alt="Dexie.js" />
</p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#tech-stack">Tech Stack</a> ·
  <a href="#getting-started">Getting Started</a> ·
  <a href="#project-structure">Project Structure</a> ·
  <a href="#contributors">Contributors</a>
</p>

</div>

---

## Overview

Modern photo galleries quickly fill up with hundreds of screenshots — **payment receipts, Wi-Fi passwords, flight details, UI references, error logs, and event posters**. Searching through them manually is slow and unreliable.

**SnapRecall** indexes your screenshots locally and lets you retrieve the exact image you need by typing or speaking what you remember, in **English** or **Roman Urdu**.

---

## Demo

> **Walkthrough video coming soon.** A guided demo covering the 3D landing experience, on-device hybrid search, smart collections, and duplicate cleanup will be embedded here.

<!-- VIDEO_PLACEHOLDER: Replace this block with the demo video embed/link once uploaded -->

<p align="center">
  <a href="https://snaprecall-pk.vercel.app">
    <img src="https://img.shields.io/badge/Try%20Live%20App-snaprecall--pk.vercel.app-0066FF?style=for-the-badge" alt="Try Live App" />
  </a>
</p>

---

## Features

### Hybrid Search (Text, Visuals & Voice)
Combines **512-d CLIP visual embeddings** with **fuzzy BM25 OCR search** via **Adaptive Reciprocal Rank Fusion (RRF)**. Supports natural **English** and **Roman Urdu** queries (automatically filtering stopwords such as `wo`, `wala`, `ka`, `ki`, and `dikhao`), alongside hands-free **voice search**.

| Example Query | Search Mode | What It Retrieves |
| :--- | :--- | :--- |
| `"Wo black dashboard design with green buttons"` | Visual (CLIP-dominant) | UI mockups by appearance — even without matching text |
| `"JazzCash payment 2500"` | OCR / fuzzy numeric boost | Receipts and transaction records, tolerant of minor OCR errors |
| `"JavaScript wala error"` | Hybrid (Dark-Mode OCR + CLIP) | Terminal and console errors from dark-mode captures |
| `"Hackathon registration deadline"` | Hybrid (OCR + Poster CLIP) | Event flyers, dates, and announcement posters |

### Dark-Mode Auto-Invert OCR
Dark-themed screenshots (code editors, terminals, dark apps) often degrade standard OCR accuracy. Prior to **Tesseract.js**, SnapRecall runs a fast Canvas preprocessing pass that detects low-luminance images (`avg luminance < 110`), auto-inverts colors, and boosts contrast for cleaner text extraction.

### Automatic Smart Collections
Screenshots are organized automatically without manual tagging using **Zero-Shot CLIP similarity (65%) + OCR rule boosters (35%)**:

| Collection | Included Screenshots |
| :--- | :--- |
| **UI & Design** | Dashboards, web interfaces, mobile screens, and design references |
| **Receipts & Payments** | JazzCash, EasyPaisa, SadaPay, NayaPay, bank transfers, and bills |
| **Code & Errors** | Editors, terminal stack traces, browser console output, and debug logs |
| **Events & Deadlines** | Hackathon posters, registration dates, and announcements |
| **Chats & Social** | WhatsApp, Discord, X (Twitter), LinkedIn, and social threads |
| **Notes & Docs** | Lecture slides, PDF pages, articles, and study notes |

### 3-Tier Duplicate Studio
Identifies redundant captures across three tiers, preserves the best copy, and supports one-tap cleanup:
- **Exact duplicates** via `SHA-256` hashing
- **Near-duplicates** via perceptual `dHash` Hamming distance
- **Semantically similar images** via `CLIP` cosine similarity

### Instant Share & Copy
Open any screenshot in the Lightbox to copy it or share directly to **WhatsApp**, **Facebook**, **Instagram**, **X (Twitter)**, **ChatGPT**, **Claude**, or **Gemini**.

### Interactive 3D Landing Experience
A scroll-driven **3D** landing page introduces the app and **unmounts completely** when entering the workspace so GPU and memory resources remain dedicated to on-device indexing.

### Private by Default, Extensible by Choice
- **Offline Scan (Default):** Indexing, embeddings, OCR, and storage execute strictly on-device inside IndexedDB.
- **HD AI Scan (Optional):** Enables higher-accuracy OCR for dense tables, small text, or Urdu using your own Gemini API key.
- **Google Drive Sync (Optional):** Backs up a private copy to a dedicated *SnapRecall Sync* folder in your own Google Drive.

### Cross-Platform Support (Web, PWA & Android)
- **Web App & Installable PWA:** Runs directly in modern browsers on Windows, macOS, Linux, iOS, and Android with offline support.
- **Android App (Capacitor):** Supports selecting gallery folders (*Screenshots*, *WhatsApp Images*, etc.), incremental import with progress tracking, auto-sync on reopen, and voice search.

---

## Architecture

SnapRecall processes screenshots **serially (1-by-1)** inside a dedicated Web Worker to keep memory usage bounded on mobile devices and the UI responsive throughout indexing.

```mermaid
flowchart LR
    A["Screenshots\n(Web / PWA / Android)"] --> B["Canvas Preprocessor\nDark-Mode Auto-Invert\n+ dHash + SHA-256"]
    B --> C["On-Device Web Worker\n(Serial 1-by-1)"]
    C --> D["CLIP Embeddings\n(@huggingface/transformers)"]
    C --> E["OCR Text\n(Tesseract.js)"]
    D --> F[("Dexie.js\nIndexedDB")]
    E --> F
    F --> G["Hybrid Search\n(Adaptive RRF +\nRoman Urdu)"]
    F --> H["Auto-Collections\n(CLIP + OCR Rules)"]
    F --> I["Duplicate Studio\n(SHA-256 / dHash / CLIP)"]
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, TypeScript 5.6, Tailwind CSS 4, Lucide Icons |
| **Build & PWA** | Vite 6, `vite-plugin-pwa` (Workbox WASM caching) |
| **3D & Motion** | Custom interactive **3D** landing experience, GSAP |
| **On-Device AI** | `@huggingface/transformers` (CLIP), `tesseract.js` (OCR) |
| **Local Database** | Dexie.js (IndexedDB) + `dexie-react-hooks` |
| **Mobile Wrapper** | Capacitor 9 (`@capacitor/android`) |
| **Optional Integrations** | Gemini API (HD Scan), Google Drive API (BYO-Cloud Sync) |

---

## Getting Started

### Prerequisites
- **Node.js** 18+ and **npm**

### 1. Clone & Install
```bash
git clone https://github.com/nouman-io/snaprecall-1.git
cd snaprecall-1
npm install
```

### 2. Start Development Server
```bash
npm run dev
```

### 3. Typecheck & Production Build
```bash
npm run typecheck
npm run build
npm run preview
```

> **Windows PowerShell note:** If script execution is restricted, use `npm.cmd run typecheck` and `npm.cmd run build`.

### 4. Sync Android Project (Optional)
```bash
npm run cap:sync
```

### Optional Environment Variables
Copy `.env.example` to `.env` to enable optional cloud integrations. The application runs fully offline without them.

| Variable | Purpose |
| :--- | :--- |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth Client ID for optional **Google Drive Sync** |
| `VITE_GEMINI_API_KEY` | Google AI Studio key for optional **HD AI Scan** |

---

## Project Structure

```text
snaprecall-1/
├── public/
│   ├── logo-full.jpg              # Full SnapRecall brand logo (JPG)
│   ├── logo-full-transparent.png  # Transparent logo (Light mode)
│   ├── logo-full-dark.png         # Transparent logo (Dark mode)
│   ├── logo-mark.jpg              # Square viewfinder mark (JPG)
│   ├── logo-mark-transparent.png  # Transparent mark (Light mode)
│   ├── logo-mark-dark.png         # Transparent mark (Dark mode)
│   ├── icon-512.png               # PWA app icon
│   ├── cards/                     # Showcase card assets
│   └── demo/                      # Sample demo screenshots
├── android/                       # Capacitor Android project
├── src/
│   ├── components/
│   │   ├── landing/               # Isolated lazy-loaded 3D landing page
│   │   ├── layout/                # Modals, scan mode switch, Drive sync
│   │   ├── timeline/              # Google Photos-style screenshot timeline
│   │   ├── lightbox/              # Full-screen preview & quick share
│   │   ├── collections/           # Auto-grouped smart collections UI
│   │   └── duplicates/            # Duplicate cleanup studio
│   ├── db/                        # Dexie IndexedDB schema & queries
│   ├── hooks/                     # Search, AI engine, voice, PWA, Drive
│   ├── lib/                       # Search engine, intelligence, preprocessing
│   ├── types/                     # Shared TypeScript contracts
│   └── workers/                   # Dedicated on-device AI Web Worker
├── AGENTS.md                      # Engineering guidelines & architecture rules
└── vite.config.ts                 # Vite + PWA configuration
```

---

## FAQ

**Are my screenshots uploaded to any server?**  
No. Offline Scan is enabled by default — CLIP embeddings, OCR, and IndexedDB storage run strictly on your device.

**How does SnapRecall handle dark-mode screenshots?**  
Before running Tesseract.js, a Canvas preprocessing pass auto-inverts and boosts contrast on low-luminance screenshots (`avg luminance < 110`).

**Are API keys required?**  
No. Both `VITE_GOOGLE_CLIENT_ID` and `VITE_GEMINI_API_KEY` are strictly optional.

---

## Roadmap

- [x] On-device CLIP + OCR hybrid search with Roman Urdu support
- [x] Dark-mode auto-invert preprocessing for OCR
- [x] Automatic smart collections & 3-tier duplicate cleanup
- [x] Installable PWA & Capacitor Android wrapper
- [ ] Desktop live folder sync (`showDirectoryPicker`)
- [ ] Expanded multilingual voice & OCR support
- [ ] Demo walkthrough video embed

---

## Contributing

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Run verification checks before committing:
   ```bash
   npm run typecheck
   npm run build
   ```
4. Open a pull request with a concise description of your changes.

---

## Contributors

<table align="center">
  <tr>
    <td align="center" width="180">
      <a href="https://github.com/mdtalhadev1">
        <img src="https://github.com/mdtalhadev1.png?size=100" width="80" style="border-radius: 50%;" alt="Talha" /><br />
        <strong>Talha</strong>
      </a>
    </td>
    <td align="center" width="180">
      <a href="https://github.com/nouman-io">
        <img src="https://github.com/nouman-io.png?size=100" width="80" style="border-radius: 50%;" alt="Nouman" /><br />
        <strong>Nouman</strong>
      </a>
    </td>
    <td align="center" width="180">
      <a href="https://github.com/4hadx">
        <img src="https://github.com/4hadx.png?size=100" width="80" style="border-radius: 50%;" alt="Ahad" /><br />
        <strong>Ahad</strong>
      </a>
    </td>
  </tr>
</table>

---

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./public/logo-mark-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="./public/logo-mark-transparent.png" />
  <img src="./public/logo-mark-transparent.png" alt="SnapRecall Mark" width="48" />
</picture>

**Private, fast, on-device screenshot search.**  
[Open SnapRecall Web App →](https://snaprecall-pk.vercel.app) · [Back to top ↑](#top)

</div>
