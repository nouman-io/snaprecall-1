<div align="center">

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/logo-full-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./public/logo-full-transparent.png" />
    <img src="./public/logo-full-transparent.png" alt="SnapRecall Logo" width="420" />
  </picture>
</p>

### **Google Photos for Screenshots**

**Find any screenshot in seconds — by words, visuals, or voice.**  
100% on-device **CLIP visual search** + **OCR**, automatic smart collections, and duplicate cleanup for **Web & Android**. Zero forced cloud uploads.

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
  <a href="#-demo-video">Demo Video</a> ·
  <a href="#-features">Features</a> ·
  <a href="#-how-it-works">How It Works</a> ·
  <a href="#-tech-stack">Tech Stack</a> ·
  <a href="#-quick-start">Quick Start</a> ·
  <a href="#-project-structure">Structure</a> ·
  <a href="#-contributors">Contributors</a>
</p>

</div>

---

## 🎯 The Problem

Everyone's gallery is buried under hundreds of screenshots — **payment receipts, Wi-Fi passwords, flight details, UI designs, error messages, and event posters**. When you actually need one, you end up scrolling for 5 minutes and still can't find it.

**SnapRecall solves this.** Type or speak what you remember — in **English** or **Roman Urdu** — and SnapRecall finds the exact screenshot instantly, right on your own device.

---

## 🎬 Demo Video

> **Coming soon** — A full walkthrough video showcasing SnapRecall's 3D landing experience, on-device hybrid search, smart collections, and duplicate studio will be embedded right here.

<!-- VIDEO_PLACEHOLDER: Replace this block with the demo video embed/link once uploaded -->

<p align="center">
  <a href="https://snaprecall-pk.vercel.app">
    <img src="https://img.shields.io/badge/%E2%96%B6%20Watch%20Demo-Coming%20Soon%20%7C%20Try%20Live%20App-0066FF?style=for-the-badge" alt="Demo Coming Soon - Try Live App" />
  </a>
</p>

---

## ✨ Features

### 1. 🔍 Hybrid Search — Text, Visuals & Voice
Combines **512-d CLIP visual embeddings** with **fuzzy BM25 OCR search** using **Adaptive Reciprocal Rank Fusion (RRF)**. Understands natural **English** and **Roman Urdu** queries (automatically cleaning stopwords like `wo`, `wala`, `ka`, `ki`, `dikhao`), and supports hands-free **voice search**.

| Example Query | Search Type | What It Finds |
| :--- | :--- | :--- |
| `"Wo black dashboard design with green buttons"` | Visual (CLIP dominant) | UI mockups by how they look — even with zero text match |
| `"JazzCash payment 2500"` | OCR / Fuzzy numeric boosted | Receipts & transactions, tolerant of minor OCR typos |
| `"JavaScript wala error"` | Hybrid (Dark-Mode OCR + CLIP) | Terminal/console errors from dark-mode screenshots |
| `"Hackathon registration deadline"` | Hybrid (OCR + Poster CLIP) | Event flyers, dates, and announcement posters |

### 2. 🌙 Dark-Mode Auto-Invert OCR
Dark screenshots (code editors, terminals, dark apps) often break standard OCR. Before running **Tesseract.js**, SnapRecall runs a fast Canvas preprocessing pass that detects low-luminance screenshots (`avg luminance < 110`), auto-inverts colors, and boosts contrast so text stays crisp and readable.

### 3. 🗂️ Automatic Smart Collections
No manual sorting. SnapRecall automatically classifies screenshots using **Zero-Shot CLIP similarity (65%) + OCR rule boosters (35%)**:

| Collection | What Gets Grouped |
| :--- | :--- |
| **UI & Design** | Dashboards, websites, mobile screens & design inspiration |
| **Receipts & Payments** | JazzCash, EasyPaisa, SadaPay, NayaPay, bank transfers & bills |
| **Code & Errors** | VS Code, terminal stack traces, browser console & debug logs |
| **Events & Deadlines** | Hackathon posters, registration dates & announcements |
| **Chats & Social** | WhatsApp, Discord, X (Twitter), LinkedIn & social posts |
| **Notes & Docs** | Lecture slides, PDF pages, articles & study notes |

### 4. 🧹 3-Tier Duplicate Studio
Took 3 screenshots of the same screen by mistake? SnapRecall groups duplicates in three tiers, keeps the best copy safe, and lets you clean extras in one tap:
- **Exact Duplicates** via `SHA-256` hash
- **Near-Duplicates** via perceptual `dHash` Hamming distance
- **Semantic Similarities** via `CLIP` cosine similarity

### 5. 🚀 Instant Share & Copy
Open any screenshot in the Lightbox and send it directly to **WhatsApp**, **Facebook**, **Instagram**, **X (Twitter)**, **ChatGPT**, **Claude**, or **Gemini** — or copy it in one tap.

### 6. ✨ Interactive 3D Landing Experience
A smooth, scroll-driven **3D** landing page introduces the product and **unmounts completely** when you enter the workspace so GPU/RAM stays completely free for on-device AI indexing.

### 7. 🔒 Private by Default, Flexible When Needed
- **Offline Scan (Default):** Indexing, embeddings, OCR, and storage run strictly on your device inside IndexedDB.
- **HD AI Scan (Optional):** Enable anytime for ultra-accurate OCR on tiny text, dense tables, or Urdu using your own free Gemini API key.
- **Google Drive Sync (Optional):** Back up a private copy to your own *SnapRecall Sync* folder in Google Drive if you want cross-device access.

### 8. 📱 Works Everywhere — Web, PWA & Android
- **Web App & Installable PWA:** Open directly in the browser on Windows, macOS, Linux, iOS, or Android — installable with offline support.
- **Android App (Capacitor):** Select gallery folders (*Screenshots*, *WhatsApp Images*, etc.), import smoothly with progress feedback, auto-sync on reopen, and search by voice.

---

## 🏗️ How It Works

SnapRecall processes screenshots **serially (1-by-1)** inside a dedicated Web Worker to keep mobile RAM safe and the UI responsive at all times.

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

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, TypeScript 5.6, Tailwind CSS 4, Lucide Icons |
| **Build & PWA** | Vite 6, `vite-plugin-pwa` (Workbox WASM caching) |
| **3D & Motion** | Custom interactive **3D** landing experience, GSAP |
| **On-Device AI** | `@huggingface/transformers` (CLIP), `tesseract.js` (OCR) |
| **Local Database** | Dexie.js (IndexedDB) + `dexie-react-hooks` |
| **Mobile Wrapper** | Capacitor 9 (`@capacitor/android`) |
| **Optional Extras** | Gemini API (HD Scan), Google Drive API (BYO-Cloud Sync) |

---

## ⚡ Quick Start

### Prerequisites
- **Node.js** 18+ and **npm**

### 1. Clone & Install
```bash
git clone https://github.com/nouman-io/snaprecall-1.git
cd snaprecall-1
npm install
```

### 2. Run Locally
```bash
npm run dev
```

### 3. Typecheck & Production Build
```bash
npm run typecheck
npm run build
npm run preview
```

> **Windows PowerShell tip:** If script execution is restricted, use `npm.cmd run typecheck` and `npm.cmd run build`.

### 4. Sync Android Project (Optional)
```bash
npm run cap:sync
```

### Optional Environment Variables
Copy `.env.example` to `.env` if you want to enable optional cloud features (the app works 100% offline without them):

| Variable | Purpose |
| :--- | :--- |
| `VITE_GOOGLE_CLIENT_ID` | Optional Google OAuth Client ID for **Google Drive BYO-Cloud Sync** |
| `VITE_GEMINI_API_KEY` | Optional free Google AI Studio key for 1-click **HD AI Scan** |

---

## 📂 Project Structure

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
├── android/                   # Capacitor Android project
├── src/
│   ├── components/
│   │   ├── landing/           # Isolated lazy-loaded 3D landing page
│   │   ├── layout/            # Modals, scan mode switch, Drive sync
│   │   ├── timeline/          # Google Photos-style screenshot timeline
│   │   ├── lightbox/          # Full-screen preview & quick share
│   │   ├── collections/       # Auto-grouped smart collections UI
│   │   └── duplicates/        # Duplicate cleanup studio
│   ├── db/                    # Dexie IndexedDB schema & queries
│   ├── hooks/                 # Search, AI engine, voice, PWA, Drive
│   ├── lib/                   # Search engine, intelligence, preprocessing
│   ├── types/                 # Shared TypeScript contracts
│   └── workers/               # Dedicated on-device AI Web Worker
├── AGENTS.md                  # Engineering guidelines & architecture rules
└── vite.config.ts             # Vite + PWA configuration
```

---

## ❓ FAQ

- **Are my screenshots uploaded to any server?**  
  No. Offline Scan is the default — CLIP embeddings, OCR, and IndexedDB storage run strictly on your device.
- **Why does dark-mode screenshot OCR stay accurate?**  
  SnapRecall runs a fast Canvas auto-invert & contrast boost on low-luminance screenshots (`avg luminance < 110`) before passing them to Tesseract.js.
- **Do I need API keys to run SnapRecall?**  
  No. Both `VITE_GOOGLE_CLIENT_ID` and `VITE_GEMINI_API_KEY` are completely optional.

---

## 🗺️ Roadmap

- [x] On-device CLIP + OCR hybrid search with Roman Urdu support
- [x] Dark-mode auto-invert preprocessing for OCR
- [x] Automatic smart collections & 3-tier duplicate cleanup
- [x] Installable PWA & Capacitor Android wrapper
- [ ] Desktop live folder sync (`showDirectoryPicker`)
- [ ] Expanded multilingual voice & OCR support
- [ ] Demo walkthrough video embed

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Run verification checks before committing:
   ```bash
   npm run typecheck
   npm run build
   ```
4. Open a Pull Request

---

## 👥 Contributors

Built together by:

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

**Built for speed, privacy, and zero screenshot chaos.**  
[Open SnapRecall Web App →](https://snaprecall-pk.vercel.app) · [Back to top ↑](#snaprecall-logo)

</div>
