# IELTS 7.5 Tea Garden · UK 🇬🇧 — Project Handoff (v5.0)

## Role & Collaboration Rules
- User is a coding beginner (copy-paste level) maintaining a 100% static, mobile-first British English IELTS Band 7.5 learning web app hosted on GitHub Pages (HTML / CSS / Vanilla JS + 1 offline Python builder — zero React/npm/bundlers/paid APIs).
- Delivery modes:
  - **Mode B (Surgical Patch)** for small edits (<= 30 lines, 1–2 spots): exact `FIND` / `REPLACE` blocks with `Ctrl+F` search phrases + plain-English micro-lesson.
  - **Mode A (Full-File)** only for brand-new files, major refactors, or when user replies `"full file"` (output 1 complete file per reply, no stubs/ellipses).
- Always run a brief **Pre-Flight Contract Check** before code and **Post-Write Self-Diagnosis Gate** after code.
- Always advise a concise **Git commit summary** at the end of updates.
- All web files (`index.html`, `app.css`, `app.js`, `garden.js`, `garden_art.js`, `manifest.json`) MUST be saved as **UTF-8 (no BOM)**. `.gitattributes` uses `* text=auto` and `*.mp3 binary` (never Git LFS); `raw_data/` stays git-ignored.

## Project Folder & `<script>` Load Order (`index.html`)
1. `app.css` (`?v=5.0`) — 4 themes (`sage`, `biscuit`, `oxford`, `night` + `auto`), density/font/handedness/granular text scales, `var(--vp-height, 100dvh)` app-shell, bottom thumb-zone filter docks, top-layer broadcast ticker (`z-index: 120`), in-garden overlay styles.
2. `garden_art.js` (`?v=5.0`) — Pure procedural 2× pixel-art `<canvas>` renderer (`window.TeaGardenArt`, 0 KB external PNGs), 6 skies (`dawn`..`night`), 4 seasons + holidays, 10 cat breeds, drooping wilted flowers, filled/empty shared milk bowl.
3. `app.js` (`?v=5.0`) — Core Dictionary (6-tier ranked debounced search, `All/Word/Sentence/Paraphrase` scope, 30-entry history, UK/US spelling normalization, Word Anatomy & Spelling Trap badges), Tab 2 Read Aloud (Ebbinghaus 70% retention SRS `1d/3d/7d/15d`, `practiceWordId` spot memory, Recall Flip, Blind Mode, Auto-Shadowing, 30s bounce-guarded Echo-Studio), global Podcast queue, Tab 5 Stats/Heatmap/200-entry Study Log/Backup/Secret Door, `window.AppAPI`.
4. `garden.js` (`?v=5.0`) — Panoramic parallax garden, 0-KB Web Audio Music Box (`🎵`), Tamagotchi AI (3 daily meal windows `morning`/`afternoon`/`evening` for hand-feeding & Shared `🥣` Milk Bowl; 1-day neglect -> wilted flower `💧 Heal` or cranky cat `🥣 Energize` via 1-question quiz; 2-day neglect -> cat goes home until a **5/5 random mixed mini-game challenge**), clean 2-resource economy (`❤️` Hearts from games/Kettle/achievements + `🌱` Seeds exclusively from 3 Daily Missions), 5 Mini-Games + Catch-Up Rescue with universal `[🔊]`/`[💬]` replay & >=70% daily bonus, `💌` spoken Word Postcard.
5. `build_vocab.py` (with `data/` CSVs & `curate_ielts_pack.py`) — Offline Python builder (`edge-tts` UK neural MP3s, MD5 bucketed paths `audio/xx/hash.mp3`). Flags: `--limit N`, `--no-audio`.

## Data & `vocab.json` Contract (`data/` -> `vocab.json`)
- **`vocab.json` schema**:
  - `meta`: `{ levels: ["Listening", "Reading", "Writing", "Speaking"], units: Record<string, string[]> }`
  - `words[]`: `{ id, word, pos, ipa, def, para, ex, level, unit, wordAudio, exAudio }`
- Skill filters & per-skill units (`unitBySkill`), POS (`ALL`, `n.`, `v.`, `adj.`, `adv.`, `phr.`, `TRAP`), Search Scope, and Podcast mode/length all persist across reloads; typed search queries are one-time and clear on `✕` or tab switch.

## Shared Conventions & Storage
- `localStorage` keys:
  - `ielts_tea_app_v1` (SRS, starred, daily counts, kettle, `searchHistory` [30], `historyLog` [200], per-tab & per-skill filters, `practiceWordId`, appearance/audio prefs).
  - `ielts_tea_garden_v1` (`hearts`, `seeds`, `skyMode`, `rain`, `musicOn`, `dayOffset`, `dailyGames`, `dailyMissions`, `bowlMealsToday`, `unlockedPets`, `activePets`, `ownedToys`, `petStates` with `mealsToday`, `plots` [36], `messes`, `achievements`, `wildlife`, `gamePrefs`, `stats`).
- Shared globals: `window.AppAPI` (`app.js`), `window.TeaGardenArt` (`garden_art.js`), `gardenBridge` (`garden.js`).
- UI conventions:
  - Top bar: `📻` Podcast + rightmost `📊` icon-only Quick-Settings dropdown (`🐇`, `🌗`, `👉/👈`, `🍵`, `🔊`, `⚙️` full Tab 5 Stats/Settings).
  - Bottom nav: 4 transparent floating items (`[🎤 Read] [🎮 Games] [🌱 Garden]` + joined `[🔍 Search… ▴]` pill mirroring `data-hand`).
  - Auto-collapsing bottom thumb-zone filter docks on Tabs 1 & 3 (hide while searching), steadily docked `⚡ 5-Min-Mix` above Tab 2 tools, unified `ⓘ` guides, persistent red dot on `🎮` while daily rewards remain, in-garden `#gardenPanel` action bubbles, top-layer `.bulletin-bar` (`z-index: 120`) above modals.

## Mandatory Mobile & iOS Safari Guardrails (NEVER Regress)
1. Inputs use `font-size: max(16px, 1rem);` (`#searchInput`, `.spell-input`) + `window.visualViewport` `--vp-height` resize & `scrollTo(0, 0)` lock.
2. Double-tap zoom blocked via viewport `user-scalable=no`, `touch-action: manipulation`, and JS `touchend`/`dblclick` guard.
3. `.card-stage { overflow: hidden; }`, `.study-card { touch-action: none; }` with `document`-level `pointerId` swipe tracking + vertical `#practiceScroll` passthrough, and `overflow-x: clip` on scroll panes.
4. Re-apply `playbackRate` inside `loadedmetadata` & `playing`; preload current + next MP3 via `AppAPI.preloadAudio()` (24-entry LRU); auto-pause Podcast & Music Box on speech/recording.
5. Echo `MediaRecorder`: prefer `audio/mp4`, call `start(200)`, 350ms bounce guard + 30s ceiling + live timer, `navigator.audioSession.type = "play-and-record"` -> `"playback"`, pass `{ type: finalMime }` to `Blob`, stop tracks on tab exit.
6. Only relative `./` paths + `.nojekyll` + `manifest.json` + `navigator.storage.persist()`.