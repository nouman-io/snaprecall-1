# AGENTS.md — SnapRecall Master Context for AI Coding Agents

> This file is the **single source of truth** for any AI coding agent (Antigravity, Codex, Cursor, Claude Code, GitHub Copilot) working on `SnapRecall`. Read this file **before** editing code.

---

## 1. Project Overview
**SnapRecall — Google Photos for Screenshots**
A **100% on-device Web App + Installable PWA** (zero backend server, zero cloud uploads) that indexes user screenshots locally using **CLIP visual embeddings** and **OCR** to power instant **Hybrid Search** (including Roman Urdu + English queries), **Automatic Collections**, **Duplicate Detection**, and a **Google Photos-style Timeline**, fronted by an interactive **3D Landing Page**.

### Core Benchmark Queries (Must Rank #1)
1. `"Wo black dashboard design with green buttons"` (Visual / CLIP dominant)
2. `"JazzCash payment 2500"` (OCR / Fuzzy numeric boosted)
3. `"JavaScript wala error"` (Hybrid: Dark-mode Auto-Invert OCR + CLIP)
4. `"Hackathon registration deadline"` (Hybrid: OCR + Poster CLIP)

---

## 2. Read These Docs First
- `docs/prd.md` — Product scope, features, and out-of-scope boundaries (v1)
- `docs/system_architecture.md` — On-device Web Worker, CLIP + OCR pipeline, Adaptive RRF formula
- `docs/app_flow_and_limitations.md` — End-to-end flow, non-goals, accuracy & limitations
- `docs/implementation_plan.md` — Tech stack, Dexie IndexedDB schema, 7-track breakdown
- `TEAM_GUIDE.md` — Branching workflow & 7-track file ownership

---

## 3. Non-Negotiable Engineering Rules
1. **100% On-Device / Zero Cloud:** Never add a remote backend server or upload user images anywhere. All AI, indexing, and IndexedDB storage run strictly on the user's device.
2. **Shared Contract Lock:** `src/types/screenshot.ts` is the shared contract across all 7 tracks. Do NOT rename or remove existing fields without coordinating across the team.
3. **3D Landing Page Isolation:** Keep the 3D landing canvas strictly inside `src/components/landing/**` (lazy-loaded) and **unmount it completely** when the user enters the main app workspace so GPU/RAM does not conflict with CLIP WebGPU/WASM.
4. **Branding Rule:** In all user-facing UI copy, README, and docs, refer to the landing visuals simply as **"3D"** (do not name the underlying 3D library in user-facing copy).
5. **Dark-Mode OCR Preprocessing:** Always run the 5ms Canvas Dark-Mode Auto-Invert & contrast boost before passing dark screenshots (avg luminance < 110) to Tesseract.js.
6. **Mobile RAM Safety:** Process screenshots **serially (1-by-1)** inside `src/workers/ai.worker.ts` and always revoke temporary `URL.createObjectURL()` URLs on unmount to avoid memory leaks.
7. **Modular Ingestion:** Keep all file/photo/folder selection logic inside `src/lib/galleryAdapter.ts` so v2 expansions (Desktop `showDirectoryPicker` / Capacitor Android `.apk`) require zero UI or AI rewrites.
8. **Never Commit `node_modules/`:** Only commit `package.json` and `package-lock.json`.

---

## 4. 7-Track File Ownership (Avoid Merge Conflicts)
| Track | Focus | Owned Files |
| :--- | :--- | :--- |
| **Track 1** | 3D Landing Page | `src/components/landing/**` |
| **Track 2** | Gallery Ingestion, Preprocessing & Demo Pack | `src/lib/galleryAdapter.ts`, `src/lib/imagePreprocess.ts`, `src/lib/demoGenerator.ts` |
| **Track 3** | Local AI Web Worker (CLIP + Dark-Mode OCR) | `src/workers/ai.worker.ts`, `src/hooks/useAIEngine.ts` |
| **Track 4** | IndexedDB & Hybrid Search (RRF + Roman Urdu) | `src/db/db.ts`, `src/lib/searchEngine.ts`, `src/hooks/useSearch.ts` |
| **Track 5** | Auto-Collections & Duplicate Detection | `src/lib/intelligence.ts` |
| **Track 6** | Core App UI (Timeline, Search Bar, Lightbox) | `src/components/layout/**`, `src/components/timeline/**`, `src/components/lightbox/**`, `src/App.tsx` |
| **Track 7** | Studios (Collections + Duplicates), PWA & QA | `src/components/collections/**`, `src/components/duplicates/**`, `public/icons/**` |

---

## 5. Verification Commands
Before committing or opening a PR, always run:
```bash
npm run typecheck
npm run build
```
*(On Windows PowerShell if script execution is restricted, use `npm.cmd run typecheck` and `npm.cmd run build`.)*
