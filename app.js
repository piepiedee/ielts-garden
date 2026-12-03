/* ==========================================================================
   app.js — IELTS 7.5 Tea Garden Core Engine (v4.0)
   Bottom Search Pill · Auto-Collapse Filters · Icon Quick-Settings · Ranked Search
   ========================================================================== */
(function (global) {
  "use strict";

  const APP_STORAGE_KEY = "ielts_tea_app_v1";
  const DAILY_GOAL = 15;
  const KETTLE_GOAL = 15;
  const PAGE_SIZE = 50;
  const MAX_SEARCH_HIST = 30;
  const MAX_STUDY_LOG = 200;
  const DAY_MS = 24 * 3600 * 1000;
  const SRS_DAYS = [0, 1, 3, 7, 15];
  const SRS_ICONS = ["🌱", "🌿", "🌸", "🌳", "👑"];
  const DECAY_LN_70 = 0.3567;

  const SKILL_SHORT_LABELS = {
    Listening: "Listen",
    Reading: "Read",
    Writing: "Write",
    Speaking: "Speak",
  };

  const POS_FILTERS = [
    { key: "ALL", label: "✨ All Words" },
    { key: "n.", label: "n. Nouns" },
    { key: "v.", label: "v. Verbs" },
    { key: "adj.", label: "adj. Adjectives" },
    { key: "adv.", label: "adv. Adverbs" },
    { key: "phr.", label: "phr. Idioms & Chunks" },
    { key: "TRAP", label: "⚠️ Spelling Traps" },
  ];

  const SEARCH_PLACEHOLDERS = {
    all: "Search…",
    word: "Word only…",
    ex: "Sentence only…",
    para: "Paraphrase…",
  };

  const THEME_META_COLORS = {
    sage: "#1a5840",
    biscuit: "#743d1d",
    oxford: "#1b3660",
    night: "#16202a",
  };

  const SKIN_ICONS = {
    sage: "🍵",
    biscuit: "🫖",
    oxford: "🎓",
    night: "🌙",
  };

  const SPELLING_TRAP_WORDS = new Set([
    "accommodation", "february", "wednesday", "calendar", "library",
    "restaurant", "environment", "government", "necessary", "separate",
    "definitely", "questionnaire", "committee", "receipt", "guarantee",
    "maintenance", "privilege", "schedule", "column", "foreign", "biscuit",
    "caffeine", "vegetarian", "colleague", "brochure", "itinerary",
    "discipline", "equipment", "leisure", "licence", "millennium",
    "miniature", "noticeable", "occurrence", "parliament", "perseverance",
    "personnel", "possession", "pronunciation", "recommend", "reference",
    "rhythm", "secretary", "souvenir", "temperature", "threshold",
    "vacuum", "vehicle", "wheelchair", "cheque", "enrolment", "instalment",
    "archaeology", "encyclopaedia", "neighbourhood", "manuscript",
  ]);

  const IRREGULAR_MAP = {
    arise: ["arose", "arisen", "arising"],
    bear: ["bore", "borne", "bearing"],
    begin: ["began", "begun", "beginning"],
    break: ["broke", "broken", "breaking"],
    bring: ["brought", "bringing"],
    build: ["built", "building"],
    catch: ["caught", "catching"],
    choose: ["chose", "chosen", "choosing"],
    come: ["came", "coming"],
    cut: ["cutting"],
    draw: ["drew", "drawn", "drawing"],
    drive: ["drove", "driven", "driving"],
    eat: ["ate", "eaten", "eating"],
    fall: ["fell", "fallen", "falling"],
    feel: ["felt", "feeling"],
    find: ["found", "finding"],
    forbid: ["forbade", "forbidden", "forbidding"],
    forget: ["forgot", "forgotten", "forgetting"],
    give: ["gave", "given", "giving"],
    go: ["went", "gone", "going"],
    grow: ["grew", "grown", "growing"],
    have: ["has", "had", "having"],
    hold: ["held", "holding"],
    keep: ["kept", "keeping"],
    know: ["knew", "known", "knowing"],
    lead: ["led", "leading"],
    leave: ["left", "leaving"],
    lose: ["lost", "losing"],
    make: ["made", "making"],
    mean: ["meant", "meaning"],
    meet: ["met", "meeting"],
    overcome: ["overcame", "overcoming"],
    overtake: ["overtook", "overtaken", "overtaking"],
    pay: ["paid", "paying"],
    put: ["putting"],
    rise: ["rose", "risen", "rising"],
    run: ["ran", "running"],
    see: ["saw", "seen", "seeing"],
    seek: ["sought", "seeking"],
    send: ["sent", "sending"],
    set: ["setting"],
    show: ["showed", "shown", "showing"],
    shrink: ["shrank", "shrunk", "shrinking"],
    spend: ["spent", "spending"],
    spread: ["spreading"],
    stand: ["stood", "standing"],
    stick: ["stuck", "sticking"],
    strike: ["struck", "striking"],
    take: ["took", "taken", "taking"],
    teach: ["taught", "teaching"],
    tell: ["told", "telling"],
    think: ["thought", "thinking"],
    understand: ["understood", "understanding"],
    undergo: ["underwent", "undergone", "undergoing"],
    uphold: ["upheld", "upholding"],
    wear: ["wore", "worn", "wearing"],
    win: ["won", "winning"],
    write: ["wrote", "written", "writing"],
    criterion: ["criteria"],
    phenomenon: ["phenomena"],
    medium: ["media"],
    analysis: ["analyses"],
    hypothesis: ["hypotheses"],
    basis: ["bases"],
    crisis: ["crises"],
    entity: ["entities"],
    subsidy: ["subsidies"],
  };

  const INFO_GUIDES = {
    dict: {
      title: "ⓘ IELTS Dictionary Guide",
      rows: [
        ["🔍 / ▴", "Search from any tab via the bottom Search Pill! Exact word matches rank first; tap ▴ for Search Scope & your last 30 searches."],
        ["🎛️ Filters", "Bottom filters remember your Skill, POS & per-skill Unit and collapse into 1 thumb pill as you scroll down."],
        ["⚡ One-Time Search", "Typing searches globally without wiping your filters—tap ✕ or switch tabs to return to your saved filters."],
        ["📊 Top-Right", "Tap 📊 for icon Quick Settings (🐇 speed, 🌗 night, 👉/👈 hand, 🍵 skin, 🔊 sound) or ⚙️ for Stats & Settings."],
      ],
    },
    practice: {
      title: "ⓘ Read Aloud, Recall & Echo-Studio",
      rows: [
        ["👈 / 👉", "Swipe sideways on the card (Right = ✅ Known, Left = 🔁 Review) to boost Ebbinghaus stability (1d→3d→7d→15d). Your card spot is saved!"],
        ["🔄", "Recall Flip shows Meaning + Paraphrase first so you actively produce the Band 7.5 English word."],
        ["⚡ / 🎧 / ▶️", "Bottom bar: ⚡ Auto-Play, 🎧 Blind Mode, ▶️ Auto-Shadowing, and 🎛️ Skill/Unit filters."],
        ["🎤 / 🗣️ / 🔁", "Play Word (🔊) or Sentence (💬), then record up to 30s (🎤)—tap 🎤 again to finish & compare (🔁)."],
        ["🫖 / ⚡ Mix", "⚡ 5-Min-Mix stays docked above the play bar for fading (<72%) words. Every 15 reviews brews a 🫖 Kettle Bonus (+1 ❤️)!"],
      ],
    },
    games: {
      title: "ⓘ IELTS Games, Catch-Up & Missions",
      rows: [
        ["🎮 / 🔊", "All 5 mini-games + Catch-Up award +1 ❤️ per day at 70%+, with universal [🔊]/[💬] audio replay in feedback!"],
        ["🎯", "Daily Missions are the ONLY source of 🌱 Seeds (+2 ❤️ +2 🌱 each, plus +2 ❤️ +1 🌱 Sweep Bonus)!"],
        ["🎛️ Filters", "Bottom filters stay remembered and collapse cleanly into a single thumb pill while scrolling."],
        ["🏆", "All 8 Tea-Garden achievements & wildlife unlocks (🐸 🦔 🐇) live at the bottom of this hub."],
      ],
    },
    garden: {
      title: "ⓘ English Cottage Tea Garden",
      rows: [
        ["⇆ / 🎵", "Drag across Willow Pond → 9×4 Word Meadow → Tea Porch. Tap 🎵 to toggle the 0-KB Garden Music Box!"],
        ["🌅 Meals", "3 daily meal windows (Morning / Afternoon / Evening) for hand-feeding cats or filling the Shared 🥣 Milk Bowl via 1-question quizzes."],
        ["🥀 / 😿", "1 unfed day wilts flowers (1-question Heal) or makes cats cranky (1-question Energize). 2 unfed days sends cats next door until you pass a 5/5 mini-game!"],
        ["💌 / 🌤️", "Tap 💌 for a spoken British Word Postcard, 🌤️ for Sky/Time, 🧹 to sweep messes, and ⛶ for Fullscreen."],
      ],
    },
  };

  // ---------------- STATE ----------------
  let vocab = [];
  let meta = { levels: ["Listening", "Reading", "Writing", "Speaking"], units: {} };
  let appState = loadAppState();
  let gardenBridge = null;

  let activeTab = "dict";
  let quickDropOpen = false;
  let dictSubOpen = false;
  let dictPage = 1;
  let spotlightEntry = null;
  let searchDropOpen = false;

  let practiceSubOpen = false;
  let practiceDeck = [];
  let practiceIdx = 0;
  let cardRevealed = false;

  const sharedAudio = new Audio();
  sharedAudio.playsInline = true;
  const audioPreloadCache = new Map();
  let currentPlayingBtn = null;
  let audioPlayToken = 0;
  let activeAudioCancel = null;

  let lastEchoTargetId = null;
  let lastEchoKind = "word";
  let recordedKind = "word";

  let shadowRunning = false;
  let shadowTimer = null;
  let shadowToken = 0;

  let mediaRecorder = null;
  let recStream = null;
  let recChunks = [];
  let recStopTimer = null;
  let recTickTimer = null;
  let recStartMs = 0;
  let recStarting = false;
  let selfAudioUrl = null;
  let activeRecMime = "";

  // Podcast queue runtime state
  let podSubOpen = false;
  let podQueue = [];
  let podIdx = 0;
  let podBarOpen = false;
  let podPlaying = false;
  let podTimer = null;
  let podToken = 0;

  let audioCtx = null;
  let bulletinTimer = null;
  let lastUrgentMsg = "";
  let searchHistSaveTimer = null;
  let lastVisibleDayKey = "";
  let lastAppliedTheme = "";

  function $(id) {
    return document.getElementById(id);
  }

  function nowMs() {
    if (gardenBridge && gardenBridge.getVirtualNowMs) {
      return gardenBridge.getVirtualNowMs();
    }
    return Date.now();
  }

  function todayKey(ms) {
    const d = new Date(ms || nowMs());
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function defaultAppState() {
    return {
      srs: {},
      starred: [],
      daily: {},
      kettle: 0,
      searchHistory: [],
      historyLog: [],
      filters: {
        dictSkill: "ALL",
        dictPos: "ALL",
        dictUnit: "ALL",
        dictUnitBySkill: {},
        practiceSkill: "ALL",
        practicePos: "ALL",
        practiceUnit: "ALL",
        practiceUnitBySkill: {},
        practiceWordId: null,
        podSkill: "ALL",
        podPos: "ALL",
        podUnit: "ALL",
        podUnitBySkill: {},
        podMode: "both",
        podLen: 0,
      },
      prefs: {
        theme: "auto",
        density: "compact",
        font: "sans",
        sfx: "on",
        speed: 1.0,
        autoPlay: false,
        blind: false,
        recallFlip: false,
        hand: "right",
        wsize: "md",
        exsize: "md",
        bsize: "md",
        hsize: "md",
        catLimit: 5,
        searchScope: "all",
      },
    };
  }

  function sanitizeFilters(rawFilters, defFilters) {
    const f = Object.assign({}, defFilters, rawFilters && typeof rawFilters === "object" ? rawFilters : {});
    f.dictUnitBySkill = f.dictUnitBySkill && typeof f.dictUnitBySkill === "object" ? Object.assign({}, f.dictUnitBySkill) : {};
    f.practiceUnitBySkill = f.practiceUnitBySkill && typeof f.practiceUnitBySkill === "object" ? Object.assign({}, f.practiceUnitBySkill) : {};
    f.practiceWordId = typeof f.practiceWordId === "string" ? f.practiceWordId : null;
    f.podUnitBySkill = f.podUnitBySkill && typeof f.podUnitBySkill === "object" ? Object.assign({}, f.podUnitBySkill) : {};
    f.podMode = f.podMode === "word" ? "word" : "both";
    f.podLen = Number(f.podLen) || 0;
    return f;
  }

  function loadAppState() {
    const def = defaultAppState();
    try {
      const raw = localStorage.getItem(APP_STORAGE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      return {
        srs: parsed.srs && typeof parsed.srs === "object" ? parsed.srs : {},
        starred: Array.isArray(parsed.starred) ? parsed.starred : [],
        daily: parsed.daily && typeof parsed.daily === "object" ? parsed.daily : {},
        kettle: typeof parsed.kettle === "number" ? parsed.kettle : 0,
        searchHistory: Array.isArray(parsed.searchHistory) ? parsed.searchHistory.slice(0, MAX_SEARCH_HIST) : [],
        historyLog: Array.isArray(parsed.historyLog) ? parsed.historyLog.slice(0, MAX_STUDY_LOG) : [],
        filters: sanitizeFilters(parsed.filters, def.filters),
        prefs: Object.assign({}, def.prefs, parsed.prefs || {}),
      };
    } catch (_) {
      return def;
    }
  }

  function saveAppState() {
    try {
      localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(appState));
    } catch (_) {}
  }

  // ---------------- KEYBOARD VIEWPORT & SCROLL AUTO-COLLAPSE ----------------
  function syncVisualViewport() {
    if (global.visualViewport) {
      const updateVp = () => {
        document.documentElement.style.setProperty("--vp-height", `${global.visualViewport.height}px`);
        if (global.scrollY !== 0 || global.scrollX !== 0) global.scrollTo(0, 0);
      };
      global.visualViewport.addEventListener("resize", updateVp);
      global.visualViewport.addEventListener("scroll", updateVp);
      updateVp();
    }
  }

  function formatCollapsedFilterLabel(skill, pos, unit) {
    if (skill === "STAR") return "⭐ Starred";
    if (skill === "AGAIN") return "🔁 Review";
    if (skill === "LEECH") return "🩹 Tricky";
    if (skill === "DUE") return "⏰ Due";
    if (skill === "ALL") return pos && pos !== "ALL" ? `🎛️ ${pos}` : "🎛️ All";
    const base = SKILL_SHORT_LABELS[skill] || skill;
    return unit && unit !== "ALL" ? `🎛️ ${base} · ${unit}` : `🎛️ ${base}`;
  }

  function bindScrollCollapse(scrollId, dockId, collapsedBtnId, subMenuId) {
    const scroller = $(scrollId);
    const dock = $(dockId);
    const pill = $(collapsedBtnId);
    if (!scroller || !dock || !pill) return;

    let lastY = 0;
    scroller.addEventListener(
      "scroll",
      () => {
        const y = scroller.scrollTop;
        const sub = $(subMenuId);
        const subOpen = sub && !sub.classList.contains("hidden");
        if (y <= 18) {
          dock.classList.remove("collapsed");
        } else if (y > 46 && y > lastY + 8 && !subOpen) {
          dock.classList.add("collapsed");
        }
        lastY = y;
      },
      { passive: true }
    );

    pill.onclick = () => {
      dock.classList.remove("collapsed");
      playSfx("tap");
    };
  }

  // ---------------- SAFE AUDIO & OVERNIGHT PWA LIFECYCLE ----------------
  function isRecordingNow() {
    return Boolean(mediaRecorder && mediaRecorder.state === "recording");
  }

  function getOrCreateAudioCtx() {
    try {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function installLifecycleGuards() {
    lastVisibleDayKey = todayKey();
    lastAppliedTheme = resolveTheme(appState.prefs.theme);

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible") return;

      if (!isRecordingNow() && audioCtx && audioCtx.state !== "running") {
        audioCtx.resume().catch(() => {});
      }

      if (gardenBridge && gardenBridge.syncDailyLifecycle) {
        gardenBridge.syncDailyLifecycle();
      }

      const curDay = todayKey();
      const curTheme = resolveTheme(appState.prefs.theme);
      const dayChanged = curDay !== lastVisibleDayKey;
      const themeChanged = curTheme !== lastAppliedTheme;

      if (themeChanged) {
        applyAllPrefs();
      }
      if (dayChanged) {
        lastVisibleDayKey = curDay;
        lastUrgentMsg = "";
        refreshViews();
        if (gardenBridge && gardenBridge.refreshGamesHub) {
          gardenBridge.refreshGamesHub();
        }
        announceUrgentNews();
      }
    });
  }

  // ---------------- EBBINGHAUS RETENTION ENGINE ----------------
  function getCardSrs(id) {
    return appState.srs[id] || { stage: 0, due: 0, lastReviewed: 0, lapses: 0, status: "new" };
  }

  function getRetentionPct(id) {
    const s = getCardSrs(id);
    if (s.status === "new" || !s.lastReviewed) return null;
    if (s.status === "again" || s.stage <= 0) return 28;
    const intervalDays = SRS_DAYS[Math.min(SRS_DAYS.length - 1, s.stage)] || 1;
    const stabilityMs = (intervalDays * DAY_MS) / DECAY_LN_70;
    const elapsedMs = Math.max(0, nowMs() - s.lastReviewed);
    const pct = Math.round(100 * Math.exp(-elapsedMs / stabilityMs));
    return Math.max(10, Math.min(100, pct));
  }

  function renderMemBadgeHtml(id) {
    const r = getRetentionPct(id);
    if (r === null) return "";
    const cls = r >= 75 ? "" : r >= 55 ? "warn" : "danger";
    const ico = r >= 75 ? "🧠" : r >= 55 ? "⏳" : "⚠️";
    return `<span class="mem-pill ${cls}" title="Ebbinghaus Memory Strength">${ico} ${r}%</span>`;
  }

  function isLeech(id) {
    return (getCardSrs(id).lapses || 0) >= 2;
  }

  function getFadingWords() {
    return vocab.filter((w) => {
      const r = getRetentionPct(w.id);
      return r !== null && r < 70;
    });
  }

  function getTrickyWords() {
    return vocab.filter((w) => isLeech(w.id));
  }

  // ---------------- BOOTSTRAP ----------------
  async function boot() {
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {});
    }

    syncVisualViewport();
    installLifecycleGuards();
    installDoubleTapGuard();
    installDropdownDismiss();
    applyAllPrefs();

    // Restore remembered filter chips immediately at 0ms
    renderDictSubMenu();
    renderPracticeSubMenu();
    renderPodSubMenu();

    bindTopBar();
    bindNavigation();
    bindDictControls();
    bindPracticeControls();
    bindPodcastControls();
    bindStatsControls();
    bindInfoModals();

    bindScrollCollapse("dictScroll", "dictFilterDock", "dictFilterCollapsed", "dictSubMenu");
    bindScrollCollapse("gamesScroll", "gameFilterDock", "gameFilterCollapsed", "gameSubMenu");

    const applySpeedRate = () => {
      sharedAudio.playbackRate = appState.prefs.speed || 1.0;
    };
    sharedAudio.addEventListener("loadedmetadata", applySpeedRate);
    sharedAudio.addEventListener("playing", applySpeedRate);

    await loadVocabData();
    renderDictSubMenu();
    renderPracticeSubMenu();
    renderPodSubMenu();
    rebuildPracticeDeck(true);
    rebuildPodQueue();
    pickSpotlightWord();
    renderDictionary();
    renderPracticeCard();
    renderStatsView();
    renderSearchHistory();
    if (gardenBridge && gardenBridge.refreshGamesHub) {
      gardenBridge.refreshGamesHub();
    }
    announceUrgentNews();
  }

  async function loadVocabData() {
    try {
      const res = await fetch("./vocab.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      vocab = Array.isArray(data.words) ? data.words : [];
      meta = data.meta || meta;
      if (!Array.isArray(meta.levels) || !meta.levels.length) {
        meta.levels = Array.from(new Set(vocab.map((w) => w.level)));
      }
      if (!meta.units) meta.units = {};
      $("totalCount").textContent = `${vocab.length.toLocaleString()} IELTS words`;
    } catch (_) {
      vocab = [];
      $("totalCount").textContent = "vocab.json needed";
      $("wordList").innerHTML = `
        <div class="empty-state">
          <strong>☕ Almost ready!</strong><br />
          Run <code>python build_vocab.py --no-audio</code> (or <code>python build_vocab.py</code>) first,
          then open via a local web server or GitHub Pages so <code>./vocab.json</code> can load.
        </div>`;
    }
  }

  function installDoubleTapGuard() {
    let lastTouchEnd = 0;
    document.addEventListener(
      "touchend",
      (e) => {
        const interactive = e.target.closest("button, a, input, select, canvas, .study-card, .hm-cell, .pod-info, .adv-head");
        const now = Date.now();
        if (!interactive && now - lastTouchEnd <= 320) {
          e.preventDefault();
        }
        lastTouchEnd = now;
      },
      { passive: false }
    );
    document.addEventListener("dblclick", (e) => {
      if (!e.target.closest("input, textarea")) e.preventDefault();
    });
  }

  function renderQuickDropState() {
    const drop = $("quickSettingsDrop");
    const btn = $("topQuickBtn");
    if (drop) drop.classList.toggle("hidden", !quickDropOpen);
    if (btn) btn.classList.toggle("active", quickDropOpen || activeTab === "stats");
  }

  function closeAllDropdowns() {
    if (quickDropOpen) {
      quickDropOpen = false;
      renderQuickDropState();
    }
    if (dictSubOpen) {
      dictSubOpen = false;
      renderDictSubMenu();
    }
    if (practiceSubOpen) {
      practiceSubOpen = false;
      renderPracticeSubMenu();
    }
    if (podSubOpen) {
      podSubOpen = false;
      renderPodSubMenu();
    }
    if (searchDropOpen) {
      searchDropOpen = false;
      renderSearchDropdownState();
    }
  }

  function installDropdownDismiss() {
    document.addEventListener("pointerdown", (e) => {
      if (quickDropOpen && !e.target.closest("#quickSettingsDrop, #topQuickBtn")) {
        quickDropOpen = false;
        renderQuickDropState();
      }
      if (dictSubOpen && !e.target.closest("#dictSubMenu, #dictFilterRow .chip.has-sub")) {
        dictSubOpen = false;
        renderDictSubMenu();
      }
      if (practiceSubOpen && !e.target.closest("#practiceSubMenu, #practiceFilterRow .chip.has-sub")) {
        practiceSubOpen = false;
        renderPracticeSubMenu();
      }
      if (podSubOpen && !e.target.closest("#podSubMenu, #podFilterRow .chip.has-sub")) {
        podSubOpen = false;
        renderPodSubMenu();
      }
      if (searchDropOpen && !e.target.closest("#navSearchPill")) {
        searchDropOpen = false;
        renderSearchDropdownState();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllDropdowns();
    });
  }

  function syncFilterChipLabels(rowId, attrName, skill, pos, unit, isOpen, arrowChar) {
    const row = $(rowId);
    if (!row) return;
    const arrow = arrowChar || "▴";
    row.querySelectorAll(`[${attrName}]`).forEach((btn) => {
      const sk = btn.getAttribute(attrName);
      btn.classList.toggle("active", sk === skill);
      if (!btn.classList.contains("has-sub")) return;

      if (sk === "ALL") {
        const suffix = skill === "ALL" && pos && pos !== "ALL" ? ` · ${pos}` : "";
        btn.innerHTML = `${esc("All" + suffix)} <i class="sub-arrow">${arrow}</i>`;
        btn.classList.toggle("sub-open", Boolean(isOpen && skill === "ALL"));
      } else {
        const base = SKILL_SHORT_LABELS[sk] || sk;
        const suffix = sk === skill && unit !== "ALL" ? ` · ${unit}` : "";
        btn.innerHTML = `${esc(base + suffix)} <i class="sub-arrow">${arrow}</i>`;
        btn.classList.toggle("sub-open", Boolean(isOpen && skill === sk));
      }
    });
  }

  // ---------------- WORD ANATOMY & IRREGULAR/VARIATION HIGHLIGHTER ----------------
  function isSpellingTrap(word) {
    return SPELLING_TRAP_WORDS.has(String(word || "").trim().toLowerCase());
  }

  function getWordAnatomy(entry) {
    const raw = (entry.word || "").trim();
    const low = raw.toLowerCase();
    const pos = (entry.pos || "").toLowerCase();

    if (SPELLING_TRAP_WORDS.has(low)) {
      return { text: "⚠️ Spelling Trap · watch double/silent letters", trap: true };
    }

    if (low.includes(" ") || pos.startsWith("phr")) {
      if (entry.level === "Speaking") return { text: "💬 Speaking Idiom / Natural Chunk", trap: false };
      if (entry.level === "Writing") return { text: "✍️ Task 1/2 Band 7.5 Collocation", trap: false };
      return { text: "🔗 Multi-Word Chunk", trap: false };
    }

    if (
      entry.level === "Listening" &&
      /(cc|mm|nn|ss|tt|rr|ll|pp|ff)/.test(low) &&
      (/(ei|ie)/.test(low) || /(ance|ence|able|ible|ary|ory)$/.test(low))
    ) {
      return { text: "⚠️ Spelling Trap · double letters & vowel pattern", trap: true };
    }

    const prefixHints = [
      [/^(un|in|im|ir|il)/, "Prefix · not / opposite"],
      [/^(counter|anti)/, "Prefix · against / opposing"],
      [/^mis/, "Prefix · wrongly / badly"],
      [/^inter/, "Prefix · between / mutual"],
      [/^(over|under)/, "Prefix · excess / shortage"],
      [/^pre/, "Prefix · before / prior"],
      [/^sub/, "Prefix · under / secondary"],
    ];

    const suffixHints = [
      [/(tion|sion)$/, "Noun (-tion/-sion) · process or state"],
      [/ment$/, "Noun (-ment) · result or action"],
      [/(ity|ness)$/, "Noun (-ity/-ness) · abstract quality"],
      [/(ance|ence)$/, "Noun (-ance/-ence) · condition"],
      [/(ise|ize)$/, "Verb (-ise) · UK spelling"],
      [/(ate|ify)$/, "Verb · cause or make"],
      [/(ous|ious|eous)$/, "Adj (-ous) · full of / quality"],
      [/(able|ible)$/, "Adj (-able/-ible) · capable of"],
      [/ive$/, "Adj (-ive) · tending to"],
      [/(ic|ical)$/, "Adj (-ic) · relating to"],
      [/ly$/, "Adv (-ly) · manner or hedging"],
    ];

    for (const [rx, label] of suffixHints) {
      if (low.length >= 6 && rx.test(low)) return { text: `🔤 ${label}`, trap: false };
    }
    for (const [rx, label] of prefixHints) {
      if (low.length >= 7 && rx.test(low)) return { text: `🧩 ${label}`, trap: false };
    }
    if (entry.level === "Reading") return { text: "📖 Academic Register · paraphrase key", trap: false };
    if (entry.level === "Writing") return { text: "✍️ Precision Essay Word", trap: false };
    return null;
  }

  function renderAnatomyHtml(entry) {
    const info = getWordAnatomy(entry);
    if (!info) return "";
    return `<span class="anatomy-chip ${info.trap ? "trap" : ""}">${esc(info.text)}</span>`;
  }

  function buildWordVariants(word) {
    const clean = (word || "").trim().toLowerCase();
    const variants = new Set([clean]);
    if (!clean) return [];

    if (!clean.includes(" ")) {
      if (IRREGULAR_MAP[clean]) IRREGULAR_MAP[clean].forEach((v) => variants.add(v));
      if (clean.endsWith("y") && clean.length >= 4 && !/[aeiou]y$/.test(clean)) {
        const stem = clean.slice(0, -1);
        variants.add(`${stem}ies`);
        variants.add(`${stem}ied`);
        variants.add(`${stem}ying`);
      } else if (clean.endsWith("e") && clean.length >= 4) {
        const stem = clean.slice(0, -1);
        variants.add(`${clean}s`);
        variants.add(`${clean}d`);
        variants.add(`${stem}ing`);
      } else {
        variants.add(`${clean}s`);
        variants.add(`${clean}es`);
        variants.add(`${clean}ed`);
        variants.add(`${clean}ing`);
      }
      if (clean.endsWith("ise")) variants.add(clean.replace(/ise$/, "ize"));
      if (clean.endsWith("our")) variants.add(clean.replace(/our$/, "or"));
    } else {
      const tokens = clean.split(/\s+/);
      const first = tokens[0];
      const rest = tokens.slice(1).join(" ");
      if (IRREGULAR_MAP[first]) {
        IRREGULAR_MAP[first].forEach((v) => variants.add(`${v} ${rest}`));
      }
      if (first.endsWith("e")) {
        variants.add(`${first}s ${rest}`);
        variants.add(`${first}d ${rest}`);
        variants.add(`${first.slice(0, -1)}ing ${rest}`);
      } else {
        variants.add(`${first}s ${rest}`);
        variants.add(`${first}ed ${rest}`);
        variants.add(`${first}ing ${rest}`);
      }
      if (clean.includes("something") || clean.includes("one's")) {
        tokens.forEach((t) => {
          if (t.length >= 4 && !["something", "one's", "with", "from", "into", "that"].includes(t)) {
            variants.add(t);
            if (IRREGULAR_MAP[t]) IRREGULAR_MAP[t].forEach((v) => variants.add(v));
          }
        });
      }
    }

    return Array.from(variants).sort((a, b) => b.length - a.length);
  }

  function highlightWordInExample(ex, word, level) {
    if (!ex) return "";
    const escRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const cls = `ex-hl ${esc(level || "")}`;
    const safeEx = esc(ex);
    const cleanW = (word || "").trim();

    if (cleanW && (/\bone's\b/i.test(cleanW) || /\bsomething\b/i.test(cleanW))) {
      const parts = cleanW.split(/\s+/).map((tok, idx) => {
        const low = tok.toLowerCase();
        if (low === "one's") return "(?:my|your|his|her|their|our|its|one's)";
        if (low === "something") return "[a-z0-9'’\\s-]{1,34}";
        if (idx === 0 && IRREGULAR_MAP[low]) {
          return `(?:${[low, ...IRREGULAR_MAP[low]].map(escRx).join("|")})`;
        }
        return escRx(tok);
      });
      const phRx = new RegExp(`\\b(${parts.join("\\s+")})\\b`, "gi");
      if (phRx.test(safeEx)) {
        return safeEx.replace(new RegExp(`\\b(${parts.join("\\s+")})\\b`, "gi"), `<span class="${cls}">$1</span>`);
      }
    }

    const variants = buildWordVariants(word);
    for (const v of variants) {
      const rx = new RegExp(`\\b(${escRx(v)})\\b`, "gi");
      if (rx.test(safeEx)) {
        return safeEx.replace(new RegExp(`\\b(${escRx(v)})\\b`, "gi"), `<span class="${cls}">$1</span>`);
      }
    }

    if (cleanW && !cleanW.includes(" ") && cleanW.length >= 5) {
      const stem = /[ey]$/.test(cleanW) ? cleanW.slice(0, -1) : cleanW;
      const stemRx = new RegExp(`\\b(${escRx(stem)}[a-z']*)\\b`, "gi");
      if (stemRx.test(safeEx)) {
        return safeEx.replace(new RegExp(`\\b(${escRx(stem)}[a-z']*)\\b`, "gi"), `<span class="${cls}">$1</span>`);
      }
    }

    return safeEx;
  }

  function posClass(pos) {
    const p = (pos || "").toLowerCase();
    if (p.startsWith("n")) return "n";
    if (p.startsWith("v")) return "v";
    if (p.startsWith("adj")) return "adj";
    if (p.startsWith("adv")) return "adv";
    if (p.startsWith("phr")) return "phr";
    return "";
  }

  function matchesPosFilter(entry, posKey) {
    if (!posKey || posKey === "ALL") return true;
    if (posKey === "TRAP") return isSpellingTrap(entry.word);
    return (entry.pos || "").toLowerCase().startsWith(posKey.replace(".", ""));
  }

  function normalizeSearch(s) {
    return (s || "")
      .toLowerCase()
      .replace(/iz(e|ed|es|ing|ation)/g, "is$1")
      .replace(/yz(e|ed|es|ing)/g, "ys$1")
      .replace(/our(s|ed|ing|able|hood)?\b/g, "or$1")
      .replace(/['’\-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  // ---------------- THEME, QUICK-SETTINGS ICONS, DENSITY & SFX ----------------
  function resolveTheme(prefTheme) {
    if (prefTheme === "auto") {
      const hr = new Date().getHours();
      return hr >= 19 || hr < 6 ? "night" : "sage";
    }
    return prefTheme || "sage";
  }

  function syncSearchScopeUi() {
    const scope = appState.prefs.searchScope || "all";
    const toggle = $("searchDropToggle");
    const input = $("searchInput");
    if (toggle) toggle.classList.toggle("scoped", scope !== "all");
    if (input) input.placeholder = SEARCH_PLACEHOLDERS[scope] || SEARCH_PLACEHOLDERS.all;
  }

  function syncQuickSettingsIcons() {
    const p = appState.prefs;
    const eff = resolveTheme(p.theme);
    const spd = Number(p.speed) === 0.8 ? 0.8 : 1.0;

    const spBtn = $("qsSpeedBtn");
    if (spBtn) {
      spBtn.textContent = spd < 1 ? "🐢" : "🐇";
      spBtn.classList.toggle("active", spd < 1);
    }

    const nBtn = $("qsNightBtn");
    if (nBtn) {
      nBtn.textContent = p.theme === "auto" ? "🌗" : eff === "night" ? "🌙" : "☀️";
      nBtn.classList.toggle("active", eff === "night");
    }

    const hBtn = $("qsHandBtn");
    if (hBtn) {
      hBtn.textContent = p.hand === "left" ? "👈" : "👉";
      hBtn.classList.toggle("active", p.hand === "left");
    }

    const skBtn = $("qsSkinBtn");
    if (skBtn) {
      skBtn.textContent = SKIN_ICONS[eff] || "🍵";
    }

    const sfxBtn = $("qsSfxBtn");
    if (sfxBtn) {
      sfxBtn.textContent = p.sfx === "off" ? "🔇" : "🔊";
      sfxBtn.classList.toggle("active", p.sfx !== "off");
    }
  }

  function applyAllPrefs() {
    const p = appState.prefs;
    const f = appState.filters;
    const effectiveTheme = resolveTheme(p.theme);
    lastAppliedTheme = effectiveTheme;
    const root = document.documentElement;
    root.setAttribute("data-theme", effectiveTheme);
    root.setAttribute("data-density", p.density || "compact");
    root.setAttribute("data-font", p.font || "sans");
    root.setAttribute("data-hand", p.hand || "right");
    root.setAttribute("data-wsize", p.wsize || "md");
    root.setAttribute("data-exsize", p.exsize || "md");
    root.setAttribute("data-bsize", p.bsize || "md");
    root.setAttribute("data-hsize", p.hsize || "md");

    const metaTheme = $("themeColorMeta");
    if (metaTheme) metaTheme.setAttribute("content", THEME_META_COLORS[effectiveTheme] || "#1a5840");

    const spd = Number(p.speed) === 0.8 ? 0.8 : 1.0;
    sharedAudio.playbackRate = spd;

    syncQuickSettingsIcons();
    syncSegActive("themeSeg", "data-theme", p.theme);
    syncSegActive("densitySeg", "data-density", p.density);
    syncSegActive("fontSeg", "data-font", p.font);
    syncSegActive("sfxSeg", "data-sfx", p.sfx);
    syncSegActive("handSeg", "data-hand", p.hand);
    syncSegActive("wordSizeSeg", "data-wsize", p.wsize);
    syncSegActive("exSizeSeg", "data-exsize", p.exsize);
    syncSegActive("badgeSizeSeg", "data-bsize", p.bsize);
    syncSegActive("hintSizeSeg", "data-hsize", p.hsize);
    syncSegActive("catLimitSeg", "data-catlim", p.catLimit);
    syncSegActive("searchScopeRow", "data-scope", p.searchScope);
    syncSegActive("podModeSeg", "data-pmode", f.podMode || "both");
    syncSegActive("podLenSeg", "data-plen", Number(f.podLen) || 0);
    syncSearchScopeUi();

    if (gardenBridge && gardenBridge.syncTheme) {
      gardenBridge.syncTheme();
    }
  }

  function syncSegActive(containerId, attr, val) {
    const el = $(containerId);
    if (!el) return;
    el.querySelectorAll(`[${attr}]`).forEach((b) => {
      b.classList.toggle("active", b.getAttribute(attr) === String(val));
    });
  }

  function playSfx(kind) {
    if (appState.prefs.sfx === "off" || isRecordingNow()) return;
    const ctx = getOrCreateAudioCtx();
    if (!ctx) return;

    const emit = () => {
      try {
        const now = ctx.currentTime;
        const tone = (freq, dur, delay, type, gainVal) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = type || "sine";
          osc.frequency.setValueAtTime(freq, now + delay);
          g.gain.setValueAtTime(gainVal || 0.06, now + delay);
          g.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(now + delay);
          osc.stop(now + delay + dur);
        };

        if (kind === "good") {
          tone(523.25, 0.11, 0, "triangle", 0.07);
          tone(659.25, 0.14, 0.08, "triangle", 0.07);
        } else if (kind === "bad") {
          tone(220, 0.14, 0, "sine", 0.06);
          tone(185, 0.18, 0.09, "sine", 0.06);
        } else if (kind === "levelup" || kind === "coin") {
          tone(587.33, 0.1, 0, "triangle", 0.07);
          tone(783.99, 0.12, 0.08, "triangle", 0.07);
          tone(1046.5, 0.2, 0.16, "triangle", 0.08);
        } else if (kind === "purr") {
          tone(392, 0.1, 0, "sine", 0.05);
          tone(493.88, 0.12, 0.09, "sine", 0.05);
        } else if (kind === "water" || kind === "plant") {
          tone(440, 0.09, 0, "sine", 0.05);
          tone(587.33, 0.12, 0.06, "sine", 0.05);
        } else {
          tone(540, 0.05, 0, "sine", 0.035);
        }
      } catch (_) {}
    };

    if (ctx.state !== "running") {
      ctx.resume().then(emit).catch(() => {});
    } else {
      emit();
    }
  }

  // ---------------- ZERO-LAG LRU AUDIO & iOS ECHO RECORDING ----------------
  function preloadAudio(urls) {
    if (!Array.isArray(urls)) return;
    urls.forEach((url) => {
      if (!url || audioPreloadCache.has(url)) return;
      if (audioPreloadCache.size >= 24) {
        const oldestKey = audioPreloadCache.keys().next().value;
        audioPreloadCache.delete(oldestKey);
      }
      const a = new Audio();
      a.preload = "auto";
      a.src = url;
      a.load();
      audioPreloadCache.set(url, a);
    });
  }

  function clearPlayingBtn() {
    if (currentPlayingBtn) {
      currentPlayingBtn.classList.remove("playing");
      currentPlayingBtn = null;
    }
  }

  function stopCurrentAudio() {
    audioPlayToken += 1;
    const cancel = activeAudioCancel;
    activeAudioCancel = null;
    if (cancel) cancel();
    else sharedAudio.pause();
    clearPlayingBtn();
  }

  function playAudio(url, btnEl, fallbackText, opts) {
    if (podPlaying && !(opts && opts.fromPodcast)) {
      pausePodcast();
    }

    stopCurrentAudio();
    const token = audioPlayToken;

    if (!url) {
      if (fallbackText && global.speechSynthesis) {
        try {
          global.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(fallbackText);
          u.lang = "en-GB";
          u.rate = appState.prefs.speed || 1.0;
          if (btnEl) {
            currentPlayingBtn = btnEl;
            btnEl.classList.add("playing");
          }
          return new Promise((resolve) => {
            let settled = false;
            const done = () => {
              if (settled) return;
              settled = true;
              if (token === audioPlayToken) {
                clearPlayingBtn();
                activeAudioCancel = null;
              }
              resolve();
            };
            activeAudioCancel = () => {
              try { global.speechSynthesis.cancel(); } catch (_) {}
              done();
            };
            u.onend = done;
            u.onerror = done;
            global.speechSynthesis.speak(u);
          });
        } catch (_) {}
      }
      showBulletin("🔇 MP3 not generated yet — run `python build_vocab.py`!", "alert");
      return Promise.resolve();
    }

    if (btnEl) {
      currentPlayingBtn = btnEl;
      btnEl.classList.add("playing");
    }

    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        if (token === audioPlayToken) {
          clearPlayingBtn();
          activeAudioCancel = null;
        }
        sharedAudio.removeEventListener("ended", done);
        sharedAudio.removeEventListener("error", done);
        resolve();
      };
      activeAudioCancel = () => {
        sharedAudio.pause();
        done();
      };
      sharedAudio.pause();
      sharedAudio.currentTime = 0;
      sharedAudio.muted = false;
      sharedAudio.volume = 1.0;
      sharedAudio.src = url;
      sharedAudio.playbackRate = appState.prefs.speed || 1.0;
      sharedAudio.addEventListener("ended", done);
      sharedAudio.addEventListener("error", done);
      sharedAudio.play().catch(done);
    });
  }

  function detectSupportedRecMime() {
    if (typeof MediaRecorder === "undefined") return "";
    const candidates = ["audio/mp4", "audio/aac", "audio/webm;codecs=opus", "audio/webm"];
    for (const m of candidates) {
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m;
    }
    return "";
  }

  function clearRecTimers() {
    clearTimeout(recStopTimer);
    clearInterval(recTickTimer);
    recStopTimer = null;
    recTickTimer = null;
  }

  async function toggleEchoRecording() {
    const recBtn = $("cardRecordBtn");
    const statusEl = $("echoStatus");
    const curItem = practiceDeck[practiceIdx];

    if (recStarting) return;

    if (mediaRecorder && mediaRecorder.state === "recording") {
      if (Date.now() - recStartMs < 350) return;
      try { mediaRecorder.stop(); } catch (_) {}
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      showBulletin("🎤 Voice recording requires HTTPS or Safari/Chrome mic permissions.", "alert");
      return;
    }

    const targetIsSentence =
      curItem &&
      lastEchoTargetId === curItem.id &&
      lastEchoKind === "ex" &&
      Boolean(curItem.exAudio || curItem.ex);
    recordedKind = targetIsSentence ? "ex" : "word";
    recStarting = true;

    try {
      if (podPlaying) pausePodcast();
      stopCurrentAudio();
      if (audioCtx && audioCtx.state === "running") {
        try { await audioCtx.suspend(); } catch (_) {}
      }
      try {
        if (navigator.audioSession) navigator.audioSession.type = "play-and-record";
      } catch (_) {
        try {
          if (navigator.audioSession) navigator.audioSession.type = "auto";
        } catch (__) {}
      }

      try {
        recStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        });
      } catch (_) {
        recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      activeRecMime = detectSupportedRecMime();
      recChunks = [];
      const opts = activeRecMime ? { mimeType: activeRecMime } : undefined;
      mediaRecorder = opts ? new MediaRecorder(recStream, opts) : new MediaRecorder(recStream);

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) recChunks.push(e.data);
      };

      mediaRecorder.onerror = (ev) => {
        clearRecTimers();
        if (recStream) {
          recStream.getTracks().forEach((t) => t.stop());
          recStream = null;
        }
        try {
          if (navigator.audioSession) navigator.audioSession.type = "playback";
        } catch (_) {}
        recBtn.classList.remove("recording");
        statusEl.classList.remove("hidden");
        const msg = ev && ev.error ? ev.error.message : "Recorder error";
        statusEl.textContent = `⚠️ Recording failed: ${msg}`;
      };

      mediaRecorder.onstop = () => {
        clearRecTimers();
        if (recStream) {
          recStream.getTracks().forEach((t) => t.stop());
          recStream = null;
        }
        recBtn.classList.remove("recording");
        try {
          if (navigator.audioSession) navigator.audioSession.type = "playback";
        } catch (_) {}

        if (!recChunks.length) {
          statusEl.classList.remove("hidden");
          statusEl.textContent = "⚠️ No audio captured — speak briefly, then tap 🎤 to finish.";
          return;
        }

        const finalMime = mediaRecorder.mimeType || activeRecMime || "audio/mp4";
        const blob = new Blob(recChunks, { type: finalMime });
        if (selfAudioUrl) URL.revokeObjectURL(selfAudioUrl);
        selfAudioUrl = URL.createObjectURL(blob);

        $("echoPlaySelfBtn").classList.remove("hidden");
        $("echoReplayBtn").classList.remove("hidden");
        statusEl.classList.remove("hidden");
        statusEl.textContent = recordedKind === "ex"
          ? "✅ Sentence recorded! Tap 🗣️ (you) or 🔁 (native sentence → you)"
          : "✅ Word recorded! Tap 🗣️ (you) or 🔁 (native word → you)";
      };

      try {
        mediaRecorder.start(200);
      } catch (_) {
        mediaRecorder.start();
      }
      recStartMs = Date.now();
      recBtn.classList.add("recording");
      statusEl.classList.remove("hidden");

      const updateRecStatus = () => {
        const secs = Math.floor((Date.now() - recStartMs) / 1000);
        const mm = String(Math.floor(secs / 60));
        const ss = String(secs % 60).padStart(2, "0");
        const lbl = recordedKind === "ex" ? "Shadowing sentence" : "Recording word";
        statusEl.textContent = `🎙️ ${lbl}… ${mm}:${ss} (tap 🎤 to stop)`;
      };
      updateRecStatus();
      clearRecTimers();
      recTickTimer = setInterval(updateRecStatus, 500);
      recStopTimer = setTimeout(() => {
        if (mediaRecorder && mediaRecorder.state === "recording") mediaRecorder.stop();
      }, 30000);
    } catch (err) {
      clearRecTimers();
      if (recStream) {
        recStream.getTracks().forEach((t) => t.stop());
        recStream = null;
      }
      try {
        if (navigator.audioSession) navigator.audioSession.type = "playback";
      } catch (_) {}
      recBtn.classList.remove("recording");
      const reason = err && err.name ? `${err.name}: ${err.message || ""}` : "Microphone permission needed";
      statusEl.classList.remove("hidden");
      statusEl.textContent = `🎤 ${reason}`;
      showBulletin(`🎤 Mic issue (${reason})`, "alert");
    } finally {
      recStarting = false;
    }
  }

  function playSelfRecording() {
    if (!selfAudioUrl) return;
    playAudio(selfAudioUrl, $("echoPlaySelfBtn"));
  }

  async function playNativeVsSelfCompare() {
    const item = practiceDeck[practiceIdx];
    if (!item || !selfAudioUrl) return;
    const statusEl = $("echoStatus");
    const useEx =
      (recordedKind === "ex" || (lastEchoTargetId === item.id && lastEchoKind === "ex")) &&
      Boolean(item.exAudio || item.ex);

    statusEl.classList.remove("hidden");
    statusEl.textContent = useEx ? "🇬🇧 Native sentence…" : "🇬🇧 Native word…";
    const nativePromise = playAudio(
      useEx ? (item.exAudio || item.wordAudio) : (item.wordAudio || item.exAudio),
      $("echoReplayBtn"),
      useEx ? item.ex : item.word
    );
    const nativeToken = audioPlayToken;
    await nativePromise;
    if (audioPlayToken !== nativeToken || activeTab !== "practice") return;

    await new Promise((r) => setTimeout(r, 260));
    if (audioPlayToken !== nativeToken || activeTab !== "practice") return;

    statusEl.textContent = "🗣️ Your voice…";
    const selfPromise = playAudio(selfAudioUrl, $("echoPlaySelfBtn"));
    const selfToken = audioPlayToken;
    await selfPromise;
    if (audioPlayToken === selfToken && activeTab === "practice") {
      statusEl.textContent = useEx ? "✅ Sentence comparison finished!" : "✅ Word comparison finished!";
    }
  }

  // ---------------- NEWS-ONLY AUTO-HIDING BROADCAST MARQUEE ----------------
  function showBulletin(text, tone) {
    const bar = $("bulletinBar");
    const track = $("bulletinTrack");
    if (!bar || !track || !text) return;

    bar.classList.remove("hidden", "alert", "danger");
    if (tone === "alert") bar.classList.add("alert");
    if (tone === "danger") bar.classList.add("danger");

    track.classList.remove("once");
    track.textContent = text;
    const dur = Math.max(8, Math.min(16, Math.round(text.length * 0.13)));
    track.style.setProperty("--ticker-dur", `${dur}s`);

    void track.offsetWidth;
    track.classList.add("once");

    clearTimeout(bulletinTimer);
    bulletinTimer = setTimeout(() => {
      bar.classList.add("hidden");
    }, dur * 1000 + 180);
  }

  function announceUrgentNews() {
    const news = gardenBridge && gardenBridge.getUrgentNews ? gardenBridge.getUrgentNews() : null;
    if (news && news.text && news.text !== lastUrgentMsg) {
      lastUrgentMsg = news.text;
      showBulletin(news.text, news.tone || "info");
    }
  }

  function confetti() {
    const layer = $("confettiLayer");
    if (!layer) return;
    const cols = ["#1d5f46", "#f3b026", "#1b6bc2", "#c23859", "#6741be", "#49c890"];
    for (let i = 0; i < 28; i++) {
      const piece = document.createElement("i");
      piece.className = "confetti-piece";
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = cols[i % cols.length];
      piece.style.animationDelay = `${Math.random() * 0.25}s`;
      layer.appendChild(piece);
      setTimeout(() => piece.remove(), 1800);
    }
  }

  // ---------------- SRS, KETTLE BREW & 200-ENTRY STUDY LOG ----------------
  function addKettlePoints(pts) {
    appState.kettle = (appState.kettle || 0) + (pts || 1);
    let brewed = false;
    while (appState.kettle >= KETTLE_GOAL) {
      appState.kettle -= KETTLE_GOAL;
      brewed = true;
      if (gardenBridge && gardenBridge.grantKettleBonus) {
        gardenBridge.grantKettleBonus();
      }
    }
    saveAppState();
    renderDailyStrip();

    if (brewed) {
      confetti();
      playSfx("levelup");
      showBulletin("🫖 Tea Kettle Brewed! +1 ❤️ Heart served in your Tea Garden!", "info");
    }
  }

  function recordPractice(wordId, quality, source) {
    const now = nowMs();
    const cur = getCardSrs(wordId);
    const prevRet = getRetentionPct(wordId);
    const wasDueOrTricky = (prevRet !== null && prevRet < 75) || (cur.lapses || 0) >= 2 || cur.status === "again";
    if (quality === "good") {
      const nextStage = Math.min(SRS_DAYS.length - 1, (cur.stage || 0) + 1);
      const nextLapses = nextStage >= 3 ? 0 : (cur.lapses || 0);
      appState.srs[wordId] = {
        stage: nextStage,
        lastReviewed: now,
        due: now + SRS_DAYS[nextStage] * DAY_MS,
        lapses: nextLapses,
        status: "known",
      };
    } else {
      appState.srs[wordId] = {
        stage: 0,
        lastReviewed: now,
        due: now,
        lapses: (cur.lapses || 0) + 1,
        status: "again",
      };
    }

    const tKey = todayKey(now);
    const prevCount = appState.daily[tKey] || 0;
    appState.daily[tKey] = prevCount + 1;

    const wordObj = vocab.find((w) => w.id === wordId);
    if (wordObj) {
      appState.historyLog.unshift({
        ts: Date.now(),
        w: wordObj.word,
        q: quality === "good" ? 1 : 0,
        s: source || "card",
      });
      if (appState.historyLog.length > MAX_STUDY_LOG) {
        appState.historyLog.length = MAX_STUDY_LOG;
      }
    }

    saveAppState();

    if (prevCount < DAILY_GOAL && appState.daily[tKey] >= DAILY_GOAL) {
      confetti();
      playSfx("levelup");
      showBulletin(`🎉 Daily goal reached (${DAILY_GOAL}/${DAILY_GOAL})! Your Tea-Garden cats are cheering!`, "info");
    }

    addKettlePoints(1);
    if ((!source || source === "card" || source === "care_quiz") && gardenBridge && gardenBridge.trackMissionEvent) {
      gardenBridge.trackMissionEvent(source === "care_quiz" ? "care_quiz" : "card_review", { wordId, quality, wasDueOrTricky });
    }
    if (activeTab === "stats") renderStatsView();
  }

  function calcStreak() {
    let streak = 0;
    const now = nowMs();
    const todayCnt = appState.daily[todayKey(now)] || 0;
    let offset = todayCnt > 0 ? 0 : 1;

    while (offset < 365) {
      const key = todayKey(now - offset * DAY_MS);
      if ((appState.daily[key] || 0) > 0) {
        streak += 1;
        offset += 1;
      } else {
        break;
      }
    }
    return streak;
  }

  function renderDailyStrip() {
    const cnt = appState.daily[todayKey()] || 0;
    const pct = Math.min(100, Math.round((cnt / DAILY_GOAL) * 100));
    const streak = calcStreak();
    const kettle = appState.kettle || 0;

    if ($("dailyCountText")) $("dailyCountText").textContent = `${cnt}/${DAILY_GOAL}`;
    if ($("dailyFill")) $("dailyFill").style.width = `${pct}%`;
    if ($("streakBadge")) $("streakBadge").textContent = `🔥 ${streak}`;
    if ($("kettleBadge")) {
      $("kettleBadge").textContent = `🫖 ${kettle}/${KETTLE_GOAL}`;
      $("kettleBadge").classList.toggle("hot", kettle >= 11);
    }
  }

  function toggleStar(wordId) {
    const idx = appState.starred.indexOf(wordId);
    const nowStarred = idx < 0;
    if (idx >= 0) appState.starred.splice(idx, 1);
    else appState.starred.push(wordId);
    saveAppState();
    playSfx("tap");
    return nowStarred;
  }

  // ---------------- TAB 1: RANKED GLOBAL SEARCH + COLLAPSIBLE BOTTOM FILTERS ----------------
  function recordSearchHistory(term) {
    const clean = (term || "").trim();
    if (clean.length < 2) return;
    const low = clean.toLowerCase();
    appState.searchHistory = [clean].concat(
      appState.searchHistory.filter((x) => x.toLowerCase() !== low)
    ).slice(0, MAX_SEARCH_HIST);
    saveAppState();
    renderSearchHistory();
  }

  function renderSearchHistory() {
    const listEl = $("searchHistoryList");
    if (!listEl) return;
    if (!appState.searchHistory.length) {
      listEl.innerHTML = `<span style="font-size:0.74rem;color:var(--muted);">No recent searches yet.</span>`;
      return;
    }
    listEl.innerHTML = appState.searchHistory
      .map((term) => `<button class="hist-chip" data-hquery="${esc(term)}">${esc(term)}</button>`)
      .join("");
    listEl.querySelectorAll("[data-hquery]").forEach((b) => {
      b.onclick = () => {
        if (activeTab !== "dict") switchTab("dict");
        const s = $("searchInput");
        s.value = b.dataset.hquery;
        $("clearSearchBtn").classList.remove("hidden");
        searchDropOpen = false;
        renderSearchDropdownState();
        dictPage = 1;
        renderDictionary();
        const ds = $("dictScroll");
        if (ds) ds.scrollTo({ top: 0, behavior: "smooth" });
      };
    });
  }

  function renderSearchDropdownState() {
    const drop = $("searchDropdown");
    const toggle = $("searchDropToggle");
    if (drop) drop.classList.toggle("hidden", !searchDropOpen);
    if (toggle) toggle.classList.toggle("open", searchDropOpen);
    syncSearchScopeUi();
  }

  function getDictFiltered() {
    const rawQ = ($("searchInput") ? $("searchInput").value : "").trim();
    const qNorm = normalizeSearch(rawQ);
    const qRawLow = rawQ.toLowerCase();
    const scope = appState.prefs.searchScope || "all";
    const starred = new Set(appState.starred);
    const f = appState.filters;

    if (qRawLow) {
      const scored = [];
      for (const w of vocab) {
        let score = 0;
        const wNorm = normalizeSearch(w.word);
        const wLow = (w.word || "").toLowerCase();
        const defLow = (w.def || "").toLowerCase();
        const paraNorm = normalizeSearch(w.para);
        const exNorm = normalizeSearch(w.ex);

        if (scope === "word" || scope === "all") {
          if (wLow === qRawLow || wNorm === qNorm) score = Math.max(score, 100);
          else if (wLow.startsWith(qRawLow) || wNorm.startsWith(qNorm)) score = Math.max(score, 80);
          else if (wLow.includes(qRawLow) || wNorm.includes(qNorm)) score = Math.max(score, 60);
        }
        if (scope === "all") {
          if (defLow === qRawLow) score = Math.max(score, 90);
          else if (defLow.includes(qRawLow)) score = Math.max(score, 40);

          if (paraNorm === qNorm) score = Math.max(score, 85);
          else if (paraNorm.includes(qNorm)) score = Math.max(score, 30);

          if (exNorm.includes(qNorm)) score = Math.max(score, 20);
          if ((w.ipa || "").toLowerCase().includes(qRawLow)) score = Math.max(score, 10);
          if ((w.unit || "").toLowerCase().includes(qRawLow)) score = Math.max(score, 10);
        }
        if (scope === "para" && paraNorm.includes(qNorm)) score = Math.max(score, 100);
        if (scope === "ex" && exNorm.includes(qNorm)) score = Math.max(score, 100);

        if (score > 0) {
          scored.push({ w, score });
        }
      }
      return scored.sort((a, b) => b.score - a.score).map((x) => x.w);
    }

    return vocab.filter((w) => {
      if (f.dictSkill === "STAR") return starred.has(w.id);
      if (f.dictSkill === "AGAIN") return getCardSrs(w.id).status === "again";
      if (f.dictSkill === "LEECH") return isLeech(w.id);
      if (f.dictSkill === "ALL") return matchesPosFilter(w, f.dictPos);
      if (w.level !== f.dictSkill) return false;
      if (f.dictUnit !== "ALL" && w.unit !== f.dictUnit) return false;
      return true;
    });
  }

  function renderDictSubMenu() {
    const row = $("dictSubMenu");
    const f = appState.filters;
    syncFilterChipLabels("dictFilterRow", "data-filter", f.dictSkill, f.dictPos, f.dictUnit, dictSubOpen, "▴");
    if ($("dictFilterCollapsed")) {
      $("dictFilterCollapsed").textContent = formatCollapsedFilterLabel(f.dictSkill, f.dictPos, f.dictUnit);
    }
    if (!row) return;

    if (!dictSubOpen || ["STAR", "AGAIN", "LEECH"].includes(f.dictSkill)) {
      row.classList.add("hidden");
      row.innerHTML = "";
      return;
    }

    if (f.dictSkill === "ALL") {
      row.classList.remove("hidden");
      row.innerHTML = POS_FILTERS.map((pf) => {
        const cnt = pf.key === "ALL"
          ? vocab.length
          : pf.key === "TRAP"
            ? vocab.filter((w) => isSpellingTrap(w.word)).length
            : vocab.filter((w) => matchesPosFilter(w, pf.key)).length;
        return `<button class="unit-chip ${pf.key === "ALL" ? "all-units" : ""} ${f.dictPos === pf.key ? "active" : ""}" data-dpos="${esc(pf.key)}">${esc(pf.label)} (${cnt})</button>`;
      }).join("");

      row.querySelectorAll("[data-dpos]").forEach((b) => {
        b.onclick = () => {
          f.dictPos = b.dataset.dpos;
          dictSubOpen = false;
          dictPage = 1;
          saveAppState();
          renderDictSubMenu();
          pickSpotlightWord();
          renderDictionary();
        };
      });
      return;
    }

    const units = meta.units[f.dictSkill] || [];
    if (!units.length) {
      row.classList.add("hidden");
      row.innerHTML = "";
      return;
    }

    const totalInSkill = vocab.filter((w) => w.level === f.dictSkill).length;
    row.classList.remove("hidden");
    row.innerHTML = [`<button class="unit-chip all-units ${f.dictUnit === "ALL" ? "active" : ""}" data-du="ALL">✨ All ${esc(f.dictSkill)} (${totalInSkill})</button>`]
      .concat(
        units.map((u) => {
          const cnt = vocab.filter((w) => w.level === f.dictSkill && w.unit === u).length;
          return `<button class="unit-chip ${f.dictUnit === u ? "active" : ""}" data-du="${esc(u)}">${esc(u)} (${cnt})</button>`;
        })
      )
      .join("");

    row.querySelectorAll("[data-du]").forEach((b) => {
      b.onclick = () => {
        f.dictUnit = b.dataset.du;
        f.dictUnitBySkill = f.dictUnitBySkill || {};
        f.dictUnitBySkill[f.dictSkill] = f.dictUnit;
        dictSubOpen = false;
        dictPage = 1;
        saveAppState();
        renderDictSubMenu();
        pickSpotlightWord();
        renderDictionary();
      };
    });
  }

  function pickSpotlightWord() {
    const list = getDictFiltered();
    const pool = list.length ? list : vocab;
    if (!pool.length) {
      $("spotlightCard").classList.add("hidden");
      return;
    }
    spotlightEntry = pool[Math.floor(Math.random() * pool.length)];
    renderSpotlight();
  }

  function renderSpotlight() {
    const card = $("spotlightCard");
    if (!spotlightEntry || ($("searchInput") && $("searchInput").value.trim())) {
      card.classList.add("hidden");
      return;
    }
    card.classList.remove("hidden");
    const w = spotlightEntry;

    const lvEl = $("spotLevel");
    lvEl.textContent = w.level;
    lvEl.className = `lvl-pill ${esc(w.level)}`;

    const uEl = $("spotUnit");
    uEl.textContent = w.unit || "";
    uEl.classList.toggle("hidden", !w.unit);

    $("spotWord").innerHTML = `
      <div class="en-line">
        ${w.pos ? `<span class="pos-tag ${posClass(w.pos)}">${esc(w.pos)}</span>` : ""}
        <strong class="headword">${esc(w.word)}</strong>
        ${w.ipa ? `<span class="ipa-part">${esc(w.ipa)}</span>` : ""}
      </div>`;
    $("spotAnatomy").innerHTML = renderAnatomyHtml(w);

    const paraEl = $("spotPara");
    if (w.para) {
      paraEl.classList.remove("hidden");
      paraEl.innerHTML = `<span class="para-line">⇄ ${esc(w.para)}</span>`;
    } else {
      paraEl.classList.add("hidden");
    }

    $("spotZh").textContent = w.def || "";
    $("spotEx").innerHTML = highlightWordInExample(w.ex, w.word, w.level);
    preloadAudio([w.wordAudio, w.exAudio]);
  }

  function renderDictionary() {
    if (!vocab.length) return;
    const rawQ = ($("searchInput") ? $("searchInput").value : "").trim();
    const list = getDictFiltered();
    const starred = new Set(appState.starred);
    const showLimit = dictPage * PAGE_SIZE;
    const slice = list.slice(0, showLimit);
    const f = appState.filters;

    renderSpotlight();
    if (rawQ) {
      const sc = appState.prefs.searchScope || "all";
      const scLbl = sc === "all" ? "ranked" : sc === "word" ? "word only" : sc === "ex" ? "sentence only" : "paraphrase";
      $("resultMeta").textContent = `🔍 ${list.length.toLocaleString()} match${list.length === 1 ? "" : "es"} (${scLbl} · one-time search)`;
    } else {
      const subNote = f.dictSkill === "ALL"
        ? (f.dictPos !== "ALL" ? ` · ${f.dictPos}` : "")
        : (!["STAR", "AGAIN", "LEECH"].includes(f.dictSkill) && f.dictUnit !== "ALL" ? ` · ${f.dictUnit}` : "");
      $("resultMeta").textContent = `${list.length.toLocaleString()} result${list.length === 1 ? "" : "s"}${subNote}`;
    }

    if (!slice.length) {
      $("wordList").innerHTML = `<div class="empty-state">No matching IELTS entries found. Try another filter or search term!</div>`;
      $("loadMoreBtn").classList.add("hidden");
      return;
    }

    $("wordList").innerHTML = slice.map((w) => {
      const srs = getCardSrs(w.id);
      const isStar = starred.has(w.id);
      const leechHtml = isLeech(w.id) ? `<span class="leech-pill" title="Missed 2+ times">🩹</span>` : "";
      return `
        <article class="word-card s-${esc(w.level)}" data-wid="${w.id}">
          <div class="wc-top">
            <div class="en-line">
              ${w.pos ? `<span class="pos-tag ${posClass(w.pos)}">${esc(w.pos)}</span>` : ""}
              <strong class="headword">${esc(w.word)}</strong>
              ${w.ipa ? `<span class="ipa-part">${esc(w.ipa)}</span>` : ""}
            </div>
            <div class="wc-badges">
              <span class="lvl-pill ${esc(w.level)}">${esc(w.level)}</span>
              ${w.unit ? `<span class="unit-pill">${esc(w.unit)}</span>` : ""}
              <button class="star-btn ${isStar ? "starred" : ""}" data-star="${w.id}" aria-label="Star">${isStar ? "★" : "☆"}</button>
            </div>
          </div>
          <div>${renderAnatomyHtml(w)}</div>
          <div class="wc-zh">${esc(w.def)}</div>
          ${w.para ? `<div><span class="para-line">⇄ ${esc(w.para)}</span></div>` : ""}
          ${w.ex ? `<div class="wc-ex">${highlightWordInExample(w.ex, w.word, w.level)}</div>` : ""}
          <div class="wc-actions">
            <button class="audio-btn primary ico-only" data-play-word="${w.id}" aria-label="Play word">
              <span class="wave-bars"><i></i><i></i><i></i></span><span>🔊</span>
            </button>
            ${w.ex ? `<button class="audio-btn ico-only" data-play-ex="${w.id}" aria-label="Play sentence"><span class="wave-bars"><i></i><i></i><i></i></span><span>💬</span></button>` : ""}
            <span class="status-dot">${leechHtml}${renderMemBadgeHtml(w.id)} ${SRS_ICONS[srs.stage || 0]}</span>
          </div>
        </article>`;
    }).join("");

    $("loadMoreBtn").classList.toggle("hidden", list.length <= showLimit);

    $("wordList").querySelectorAll("[data-star]").forEach((btn) => {
      btn.onclick = () => {
        const nowStarred = toggleStar(btn.dataset.star);
        const rawQuery = ($("searchInput") ? $("searchInput").value : "").trim();
        if (!rawQuery && appState.filters.dictSkill === "STAR") {
          renderDictionary();
        } else {
          btn.classList.toggle("starred", nowStarred);
          btn.textContent = nowStarred ? "★" : "☆";
        }
      };
    });
    $("wordList").querySelectorAll("[data-play-word]").forEach((btn) => {
      btn.onclick = () => {
        const q = ($("searchInput") ? $("searchInput").value : "").trim();
        if (q) recordSearchHistory(q);
        const entry = vocab.find((x) => x.id === btn.dataset.playWord);
        if (entry) playAudio(entry.wordAudio, btn, entry.word);
      };
    });
    $("wordList").querySelectorAll("[data-play-ex]").forEach((btn) => {
      btn.onclick = () => {
        const q = ($("searchInput") ? $("searchInput").value : "").trim();
        if (q) recordSearchHistory(q);
        const entry = vocab.find((x) => x.id === btn.dataset.playEx);
        if (entry) playAudio(entry.exAudio, btn, entry.ex);
      };
    });
  }

  function syncSearchingState(isFocused) {
    const view = $("view-dict");
    const searchEl = $("searchInput");
    if (!view || !searchEl) return;
    const searching = Boolean(isFocused || document.activeElement === searchEl || searchEl.value.trim());
    view.classList.toggle("is-searching", searching);
  }

  function clearTempSearch() {
    const searchEl = $("searchInput");
    if (!searchEl) return;
    if (searchEl.value) {
      searchEl.value = "";
      $("clearSearchBtn").classList.add("hidden");
      dictPage = 1;
      renderDictionary();
    }
    syncSearchingState(false);
  }

  function bindDictControls() {
    const searchEl = $("searchInput");
    const clearBtn = $("clearSearchBtn");
    let searchTimer = null;

    if ($("navSearchBtn")) {
      $("navSearchBtn").onclick = () => {
        if (activeTab !== "dict") {
          switchTab("dict");
        } else if (searchEl) {
          searchEl.focus();
        }
      };
    }

    if ($("searchDropToggle")) {
      $("searchDropToggle").onclick = (e) => {
        e.stopPropagation();
        searchDropOpen = !searchDropOpen;
        renderSearchHistory();
        renderSearchDropdownState();
      };
    }

    if ($("searchScopeRow")) {
      $("searchScopeRow").querySelectorAll("[data-scope]").forEach((b) => {
        b.onclick = () => {
          appState.prefs.searchScope = b.dataset.scope;
          saveAppState();
          applyAllPrefs();
          searchDropOpen = false;
          renderSearchDropdownState();
          dictPage = 1;
          renderDictionary();
        };
      });
    }

    if ($("clearSearchHistBtn")) {
      $("clearSearchHistBtn").onclick = () => {
        appState.searchHistory = [];
        saveAppState();
        renderSearchHistory();
      };
    }

    if (searchEl) {
      searchEl.addEventListener("focus", () => {
        if (activeTab !== "dict") switchTab("dict");
        if (dictSubOpen) {
          dictSubOpen = false;
          renderDictSubMenu();
        }
        syncSearchingState(true);
        const ds = $("dictScroll");
        if (ds) ds.scrollTo({ top: 0, behavior: "smooth" });
      });

      searchEl.addEventListener("blur", () => {
        setTimeout(() => syncSearchingState(false), 90);
      });

      searchEl.addEventListener("input", () => {
        if (activeTab !== "dict") switchTab("dict");
        const val = searchEl.value.trim();
        clearBtn.classList.toggle("hidden", !val);
        syncSearchingState(true);
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          dictPage = 1;
          renderDictionary();
          const ds = $("dictScroll");
          if (ds) ds.scrollTo({ top: 0, behavior: "smooth" });
        }, 120);

        clearTimeout(searchHistSaveTimer);
        if (val.length >= 2) {
          searchHistSaveTimer = setTimeout(() => recordSearchHistory(val), 1100);
        }
      });

      searchEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && searchEl.value.trim()) {
          recordSearchHistory(searchEl.value.trim());
          searchDropOpen = false;
          renderSearchDropdownState();
          searchEl.blur();
          const ds = $("dictScroll");
          if (ds) ds.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
    }

    if (clearBtn) {
      clearBtn.onclick = () => {
        clearTempSearch();
      };
    }

    const row = $("dictFilterRow");
    if (row) {
      row.querySelectorAll("[data-filter]").forEach((btn) => {
        btn.onclick = () => {
          const val = btn.dataset.filter;
          const isSub = btn.classList.contains("has-sub");
          const f = appState.filters;
          f.dictUnitBySkill = f.dictUnitBySkill || {};
          const alreadyActive = f.dictSkill === val;

          if (isSub) {
            if (alreadyActive) {
              dictSubOpen = !dictSubOpen;
            } else {
              f.dictSkill = val;
              f.dictUnit = val === "ALL" ? "ALL" : (f.dictUnitBySkill[val] || "ALL");
              dictSubOpen = true;
              dictPage = 1;
            }
          } else {
            f.dictSkill = val;
            f.dictUnit = "ALL";
            dictSubOpen = false;
            dictPage = 1;
          }

          saveAppState();
          renderDictSubMenu();
          pickSpotlightWord();
          renderDictionary();
        };
      });
    }

    if ($("spotNextBtn")) $("spotNextBtn").onclick = pickSpotlightWord;
    if ($("spotPlayWord")) $("spotPlayWord").onclick = () => spotlightEntry && playAudio(spotlightEntry.wordAudio, $("spotPlayWord"), spotlightEntry.word);
    if ($("spotPlayEx")) $("spotPlayEx").onclick = () => spotlightEntry && playAudio(spotlightEntry.exAudio, $("spotPlayEx"), spotlightEntry.ex);
    if ($("loadMoreBtn")) $("loadMoreBtn").onclick = () => { dictPage += 1; renderDictionary(); };
  }

  // ---------------- TAB 2: READ ALOUD / RECALL FLIP / FULL-CARD SWIPE ----------------
  function getPracticePool() {
    const starred = new Set(appState.starred);
    const f = appState.filters;
    return vocab.filter((w) => {
      if (f.practiceSkill === "STAR") return starred.has(w.id);
      if (f.practiceSkill === "AGAIN") return getCardSrs(w.id).status === "again";
      if (f.practiceSkill === "LEECH") return isLeech(w.id);
      if (f.practiceSkill === "ALL") return matchesPosFilter(w, f.practicePos);
      if (w.level !== f.practiceSkill) return false;
      if (f.practiceUnit !== "ALL" && w.unit !== f.practiceUnit) return false;
      return true;
    });
  }

  function rebuildPracticeDeck(keepOrder) {
    const pool = getPracticePool();
    practiceDeck = keepOrder ? pool.slice() : shuffle(pool);
    practiceIdx = 0;
    if (keepOrder && appState.filters.practiceWordId && practiceDeck.length) {
      const savedIdx = practiceDeck.findIndex((w) => w.id === appState.filters.practiceWordId);
      if (savedIdx >= 0) practiceIdx = savedIdx;
    }
    cardRevealed = false;
    updateDueMixBadge();
  }

  function updateDueMixBadge() {
    const fading = getFadingWords().length;
    const tricky = getTrickyWords().length;
    if ($("dueCountBadge")) {
      $("dueCountBadge").textContent = `Tipping-Point: ${fading} fading · ${tricky} tricky`;
    }
  }

  function startFiveMinMix() {
    if (!vocab.length) return;
    stopAutoShadow();
    const scored = vocab.map((w) => {
      const s = getCardSrs(w.id);
      const r = getRetentionPct(w.id);
      let prio = 3;
      let sub = r !== null ? r : 100;
      if (s.status === "again" || (s.lapses || 0) >= 2) prio = 0;
      else if (r !== null && r <= 75) prio = 1;
      else if (s.status === "new") prio = 2;
      return { w, prio, sub, rnd: Math.random() };
    });
    scored.sort((a, b) => a.prio - b.prio || a.sub - b.sub || a.rnd - b.rnd);
    practiceDeck = scored.slice(0, 15).map((x) => x.w);
    practiceIdx = 0;
    cardRevealed = false;
    renderPracticeCard();
    showBulletin("⚡ 5-Min-Mix ready — targeting your Ebbinghaus tipping-point words!", "info");
  }

  function renderPracticeSubMenu() {
    const row = $("practiceSubMenu");
    const f = appState.filters;
    syncFilterChipLabels("practiceFilterRow", "data-deck", f.practiceSkill, f.practicePos, f.practiceUnit, practiceSubOpen, "▴");
    if (!row) return;

    if (!practiceSubOpen || ["STAR", "AGAIN", "LEECH"].includes(f.practiceSkill)) {
      row.classList.add("hidden");
      row.innerHTML = "";
      return;
    }

    if (f.practiceSkill === "ALL") {
      row.classList.remove("hidden");
      row.innerHTML = POS_FILTERS.map((pf) => {
        const cnt = pf.key === "ALL"
          ? vocab.length
          : pf.key === "TRAP"
            ? vocab.filter((w) => isSpellingTrap(w.word)).length
            : vocab.filter((w) => matchesPosFilter(w, pf.key)).length;
        return `<button class="unit-chip ${pf.key === "ALL" ? "all-units" : ""} ${f.practicePos === pf.key ? "active" : ""}" data-ppos="${esc(pf.key)}">${esc(pf.label)} (${cnt})</button>`;
      }).join("");

      row.querySelectorAll("[data-ppos]").forEach((b) => {
        b.onclick = () => {
          f.practicePos = b.dataset.ppos;
          practiceSubOpen = false;
          saveAppState();
          rebuildPracticeDeck(false);
          renderPracticeSubMenu();
          renderPracticeCard();
        };
      });
      return;
    }

    const units = meta.units[f.practiceSkill] || [];
    if (!units.length) {
      row.classList.add("hidden");
      row.innerHTML = "";
      return;
    }

    const totalInSkill = vocab.filter((w) => w.level === f.practiceSkill).length;
    row.classList.remove("hidden");
    row.innerHTML = [`<button class="unit-chip all-units ${f.practiceUnit === "ALL" ? "active" : ""}" data-pu="ALL">✨ All ${esc(f.practiceSkill)} (${totalInSkill})</button>`]
      .concat(
        units.map((u) => {
          const cnt = vocab.filter((w) => w.level === f.practiceSkill && w.unit === u).length;
          return `<button class="unit-chip ${f.practiceUnit === u ? "active" : ""}" data-pu="${esc(u)}">${esc(u)} (${cnt})</button>`;
        })
      )
      .join("");

    row.querySelectorAll("[data-pu]").forEach((b) => {
      b.onclick = () => {
        f.practiceUnit = b.dataset.pu;
        f.practiceUnitBySkill = f.practiceUnitBySkill || {};
        f.practiceUnitBySkill[f.practiceSkill] = f.practiceUnit;
        practiceSubOpen = false;
        saveAppState();
        rebuildPracticeDeck(false);
        renderPracticeSubMenu();
        renderPracticeCard();
      };
    });
  }

  function renderPracticeCard() {
    renderDailyStrip();
    const counter = $("deckCounter");
    const card = $("studyCard");

    $("echoPlaySelfBtn").classList.add("hidden");
    $("echoReplayBtn").classList.add("hidden");
    $("echoStatus").classList.add("hidden");

    if (!practiceDeck.length) {
      counter.textContent = "0/0";
      card.className = "study-card";
      $("cardWord").innerHTML = `<div class="empty-state">No cards match this filter yet!</div>`;
      $("cardAnatomy").innerHTML = "";
      $("recallPrompt").classList.add("hidden");
      $("cardMemPill").classList.add("hidden");
      $("cardLeechPill").classList.add("hidden");
      $("cardAnswer").classList.add("hidden");
      $("revealBtn").classList.add("hidden");
      return;
    }

    if (practiceIdx >= practiceDeck.length) practiceIdx = 0;
    if (practiceIdx < 0) practiceIdx = practiceDeck.length - 1;

    const item = practiceDeck[practiceIdx];
    if (appState.filters.practiceWordId !== item.id) {
      appState.filters.practiceWordId = item.id;
      saveAppState();
    }
    if (lastEchoTargetId !== item.id) {
      lastEchoTargetId = item.id;
      lastEchoKind = "word";
      recordedKind = "word";
    }

    const nextItem = practiceDeck[(practiceIdx + 1) % practiceDeck.length];
    preloadAudio([item.wordAudio, item.exAudio, nextItem ? nextItem.wordAudio : "", nextItem ? nextItem.exAudio : ""]);

    counter.textContent = `${practiceIdx + 1}/${practiceDeck.length}`;
    card.className = `study-card s-${esc(item.level)}`;
    card.style.transform = "";
    card.style.opacity = "1";
    $("stampLeft").style.opacity = "0";
    $("stampRight").style.opacity = "0";

    const lvEl = $("cardLevel");
    lvEl.textContent = item.level;
    lvEl.className = `lvl-pill ${esc(item.level)}`;

    const uEl = $("cardUnitPill");
    uEl.textContent = item.unit || "";
    uEl.classList.toggle("hidden", !item.unit);

    const posEl = $("cardPos");
    posEl.textContent = item.pos || "word";
    posEl.className = `pos-tag ${posClass(item.pos)}`;

    const srs = getCardSrs(item.id);
    $("cardSrsDot").textContent = SRS_ICONS[srs.stage || 0];

    const r = getRetentionPct(item.id);
    const memEl = $("cardMemPill");
    if (r === null) {
      memEl.classList.add("hidden");
    } else {
      memEl.classList.remove("hidden", "warn", "danger");
      if (r < 55) memEl.classList.add("danger");
      else if (r < 75) memEl.classList.add("warn");
      memEl.textContent = `${r >= 75 ? "🧠" : r >= 55 ? "⏳" : "⚠️"} ${r}%`;
    }
    $("cardLeechPill").classList.toggle("hidden", !isLeech(item.id));

    const isStar = appState.starred.includes(item.id);
    const starBtn = $("cardStarBtn");
    starBtn.textContent = isStar ? "★" : "☆";
    starBtn.classList.toggle("starred", isStar);

    const blind = Boolean(appState.prefs.blind) && !cardRevealed;
    const recallFlip = Boolean(appState.prefs.recallFlip) && !cardRevealed;

    $("cardWord").classList.toggle("hidden", blind || recallFlip);
    $("cardAnatomy").classList.toggle("hidden", blind || recallFlip);
    $("blindHint").classList.toggle("hidden", !blind);

    const recallEl = $("recallPrompt");
    if (recallFlip) {
      recallEl.classList.remove("hidden");
      recallEl.innerHTML = `
        <strong>${esc(item.def)}</strong>
        <span>${item.para ? `⇄ Band 7.5 upgrade for: ${esc(item.para)}` : `Recall the exact ${esc(item.pos || "IELTS")} expression`}</span>
      `;
    } else {
      recallEl.classList.add("hidden");
    }

    $("cardWord").innerHTML = `
      <div class="en-line">
        <strong class="headword">${esc(item.word)}</strong>
        ${item.ipa ? `<span class="ipa-part">${esc(item.ipa)}</span>` : ""}
      </div>`;
    $("cardAnatomy").innerHTML = renderAnatomyHtml(item);

    $("cardZh").textContent = item.def || "";
    const paraEl = $("cardPara");
    if (item.para) {
      paraEl.classList.remove("hidden");
      paraEl.innerHTML = `<span class="para-line">⇄ ${esc(item.para)}</span>`;
    } else {
      paraEl.classList.add("hidden");
    }
    $("cardEx").innerHTML = highlightWordInExample(item.ex, item.word, item.level);

    $("cardAnswer").classList.toggle("hidden", !cardRevealed);
    $("revealBtn").classList.toggle("hidden", cardRevealed);

    $("autoPlayToggle").classList.toggle("active", Boolean(appState.prefs.autoPlay));
    $("blindToggle").classList.toggle("active", Boolean(appState.prefs.blind));
    $("recallFlipToggle").classList.toggle("active", Boolean(appState.prefs.recallFlip));

    if (appState.prefs.autoPlay && !shadowRunning && !recallFlip && activeTab === "practice") {
      lastEchoTargetId = item.id;
      lastEchoKind = "word";
      setTimeout(() => {
        if (activeTab === "practice" && practiceDeck[practiceIdx] && practiceDeck[practiceIdx].id === item.id) {
          playAudio(item.wordAudio, $("cardPlayWord"), item.word);
        }
      }, 80);
    }
  }

  function revealCardAnswer() {
    cardRevealed = true;
    $("cardWord").classList.remove("hidden");
    $("cardAnatomy").classList.remove("hidden");
    $("blindHint").classList.add("hidden");
    $("recallPrompt").classList.add("hidden");
    $("cardAnswer").classList.remove("hidden");
    $("revealBtn").classList.add("hidden");

    if (appState.prefs.recallFlip && practiceDeck[practiceIdx]) {
      const item = practiceDeck[practiceIdx];
      lastEchoTargetId = item.id;
      lastEchoKind = "word";
      playAudio(item.wordAudio, $("cardPlayWord"), item.word);
    }
  }

  function stepPracticeCard(delta) {
    if (!practiceDeck.length) return;
    practiceIdx = (practiceIdx + delta + practiceDeck.length) % practiceDeck.length;
    cardRevealed = false;
    renderPracticeCard();
  }

  function rateCurrentCard(quality) {
    if (!practiceDeck.length) return;
    const item = practiceDeck[practiceIdx];
    recordPractice(item.id, quality, "card");
    playSfx(quality === "good" ? "good" : "bad");
    updateDueMixBadge();
    stepPracticeCard(1);
  }

  function stopAutoShadow() {
    shadowRunning = false;
    shadowToken += 1;
    clearTimeout(shadowTimer);
    stopCurrentAudio();
    if ($("autoShadowBtn")) $("autoShadowBtn").classList.remove("running");
    if ($("shadowStatus")) $("shadowStatus").classList.add("hidden");
  }

  async function runShadowStep(token) {
    const myToken = token !== undefined ? token : ++shadowToken;
    if (!shadowRunning || myToken !== shadowToken || !practiceDeck.length || activeTab !== "practice") {
      if (myToken === shadowToken) stopAutoShadow();
      return;
    }
    const item = practiceDeck[practiceIdx];
    const st = $("shadowStatus");
    st.classList.remove("hidden");
    st.textContent = "🔊 Listen to word…";
    lastEchoTargetId = item.id;
    lastEchoKind = "word";
    await playAudio(item.wordAudio, $("cardPlayWord"), item.word);
    if (!shadowRunning || myToken !== shadowToken) return;

    st.textContent = "🎙️ Repeat word aloud…";
    await new Promise((r) => { shadowTimer = setTimeout(r, 1200); });
    if (!shadowRunning || myToken !== shadowToken) return;

    if (item.ex) {
      revealCardAnswer();
      st.textContent = "💬 Listen to sentence…";
      lastEchoTargetId = item.id;
      lastEchoKind = "ex";
      await playAudio(item.exAudio, $("cardPlayEx"), item.ex);
      if (!shadowRunning || myToken !== shadowToken) return;
      st.textContent = "🎙️ Shadow the sentence…";
      await new Promise((r) => { shadowTimer = setTimeout(r, 2000); });
      if (!shadowRunning || myToken !== shadowToken) return;
    }

    stepPracticeCard(1);
    shadowTimer = setTimeout(() => runShadowStep(myToken), 300);
  }

  function bindPracticeControls() {
    let swipeBusy = false;

    const pRow = $("practiceFilterRow");
    if (pRow) {
      pRow.querySelectorAll("[data-deck]").forEach((btn) => {
        btn.onclick = () => {
          stopAutoShadow();
          const val = btn.dataset.deck;
          const isSub = btn.classList.contains("has-sub");
          const f = appState.filters;
          f.practiceUnitBySkill = f.practiceUnitBySkill || {};
          const alreadyActive = f.practiceSkill === val;

          if (isSub) {
            if (alreadyActive) {
              practiceSubOpen = !practiceSubOpen;
            } else {
              f.practiceSkill = val;
              f.practiceUnit = val === "ALL" ? "ALL" : (f.practiceUnitBySkill[val] || "ALL");
              practiceSubOpen = true;
              rebuildPracticeDeck(false);
            }
          } else {
            f.practiceSkill = val;
            f.practiceUnit = "ALL";
            practiceSubOpen = false;
            rebuildPracticeDeck(false);
          }

          saveAppState();
          renderPracticeSubMenu();
          renderPracticeCard();
        };
      });
    }

    $("autoPlayToggle").onclick = () => {
      appState.prefs.autoPlay = !appState.prefs.autoPlay;
      saveAppState();
      renderPracticeCard();
    };
    $("blindToggle").onclick = () => {
      appState.prefs.blind = !appState.prefs.blind;
      if (appState.prefs.blind) appState.prefs.recallFlip = false;
      saveAppState();
      renderPracticeCard();
    };
    $("recallFlipToggle").onclick = () => {
      appState.prefs.recallFlip = !appState.prefs.recallFlip;
      if (appState.prefs.recallFlip) appState.prefs.blind = false;
      saveAppState();
      renderPracticeCard();
    };
    $("shuffleBtn").onclick = () => {
      practiceDeck = shuffle(practiceDeck);
      practiceIdx = 0;
      cardRevealed = false;
      playSfx("tap");
      renderPracticeCard();
    };
    $("autoShadowBtn").onclick = () => {
      if (shadowRunning) {
        stopAutoShadow();
      } else {
        if (podPlaying) pausePodcast();
        shadowRunning = true;
        $("autoShadowBtn").classList.add("running");
        runShadowStep();
      }
    };

    $("cardPlayWord").onclick = () => {
      const item = practiceDeck[practiceIdx];
      if (!item) return;
      lastEchoTargetId = item.id;
      lastEchoKind = "word";
      playAudio(item.wordAudio, $("cardPlayWord"), item.word);
    };
    $("cardPlayEx").onclick = () => {
      const item = practiceDeck[practiceIdx];
      if (!item) return;
      lastEchoTargetId = item.id;
      lastEchoKind = "ex";
      playAudio(item.exAudio, $("cardPlayEx"), item.ex);
    };
    $("cardRecordBtn").onclick = toggleEchoRecording;
    $("echoPlaySelfBtn").onclick = playSelfRecording;
    $("echoReplayBtn").onclick = playNativeVsSelfCompare;

    $("cardStarBtn").onclick = () => {
      const item = practiceDeck[practiceIdx];
      if (!item) return;
      toggleStar(item.id);
      renderPracticeCard();
    };

    $("revealBtn").onclick = revealCardAnswer;
    $("blindHint").onclick = () => {
      const item = practiceDeck[practiceIdx];
      if (!item) return;
      lastEchoTargetId = item.id;
      lastEchoKind = "word";
      playAudio(item.wordAudio, $("cardPlayWord"), item.word);
    };

    $("prevCardBtn").onclick = () => { if (!swipeBusy) stepPracticeCard(-1); };
    $("nextCardBtn").onclick = () => { if (!swipeBusy) stepPracticeCard(1); };
    $("markAgainBtn").onclick = () => { if (!swipeBusy) rateCurrentCard("again"); };
    $("markKnownBtn").onclick = () => { if (!swipeBusy) rateCurrentCard("good"); };
    $("quickMixBtn").onclick = startFiveMinMix;

    const card = $("studyCard");
    let activePointerId = null;
    let startX = 0;
    let startY = 0;
    let lastY = 0;
    let dx = 0;
    let swiping = false;
    let lockedAxis = null;

    card.addEventListener("pointerdown", (e) => {
      if (swipeBusy || swiping || e.target.closest("button, input, a")) return;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      lastY = e.clientY;
      dx = 0;
      swiping = true;
      lockedAxis = null;
      card.classList.add("dragging");
    });

    document.addEventListener("pointermove", (e) => {
      if (!swiping || e.pointerId !== activePointerId) return;
      const moveX = e.clientX - startX;
      const moveY = e.clientY - startY;

      if (!lockedAxis) {
        if (Math.abs(moveY) > 8 && Math.abs(moveY) > Math.abs(moveX)) {
          lockedAxis = "y";
          card.classList.remove("dragging");
        } else if (Math.abs(moveX) >= 6) {
          lockedAxis = "x";
        }
      }

      if (lockedAxis === "y") {
        const scroller = $("practiceScroll");
        if (scroller) scroller.scrollTop -= e.clientY - lastY;
        lastY = e.clientY;
        return;
      }
      if (lockedAxis !== "x") return;

      dx = moveX;
      const rot = Math.max(-12, Math.min(12, dx * 0.05));
      card.style.transform = `translateX(${dx}px) rotate(${rot}deg)`;
      const strength = Math.min(1, Math.abs(dx) / 95);
      $("stampRight").style.opacity = dx > 10 ? String(strength) : "0";
      $("stampLeft").style.opacity = dx < -10 ? String(strength) : "0";
    });

    const endSwipe = (e) => {
      if (!swiping || e.pointerId !== activePointerId) return;
      swiping = false;
      activePointerId = null;
      card.classList.remove("dragging");

      if (lockedAxis === "x" && Math.abs(dx) >= 75) {
        const isRight = dx > 0;
        swipeBusy = true;
        card.style.transform = `translateX(${isRight ? 420 : -420}px) rotate(${isRight ? 16 : -16}deg)`;
        card.style.opacity = "0";
        setTimeout(() => {
          swipeBusy = false;
          rateCurrentCard(isRight ? "good" : "again");
        }, 150);
      } else {
        card.style.transform = "";
        $("stampRight").style.opacity = "0";
        $("stampLeft").style.opacity = "0";
      }
    };

    document.addEventListener("pointerup", endSwipe);
    document.addEventListener("pointercancel", endSwipe);
  }

  // ---------------- PODCAST (ALL FILTERS, MODE & LENGTH REMEMBERED!) ----------------
  function rebuildPodQueue() {
    const starred = new Set(appState.starred);
    const f = appState.filters;
    let pool = vocab.filter((w) => {
      if (f.podSkill === "STAR") return starred.has(w.id);
      if (f.podSkill === "AGAIN") return getCardSrs(w.id).status === "again";
      if (f.podSkill === "LEECH") return isLeech(w.id);
      if (f.podSkill === "ALL") return matchesPosFilter(w, f.podPos);
      if (w.level !== f.podSkill) return false;
      if (f.podUnit !== "ALL" && w.unit !== f.podUnit) return false;
      return true;
    });
    const len = Number(f.podLen) || 0;
    if (len > 0) pool = pool.slice(0, len);
    podQueue = pool;
    if (podIdx >= podQueue.length) podIdx = 0;
    renderPodcastUi();
  }

  function renderPodcastUi() {
    const bar = $("podcastBar");
    const listEl = $("podQueueList");
    const topBtn = $("topPodcastBtn");
    if (topBtn) topBtn.classList.toggle("active", podBarOpen);

    const cur = podQueue[podIdx];
    if (bar) {
      bar.classList.toggle("hidden", !podBarOpen);
      if (podBarOpen) {
        $("podCounter").textContent = podQueue.length ? `📻 ${podIdx + 1}/${podQueue.length}` : "📻 0/0";
        $("podWord").textContent = cur ? cur.word : "—";
        $("podZh").textContent = cur ? cur.def : "";
        const ppBtn = $("podPlayPauseBtn");
        if (ppBtn) {
          ppBtn.textContent = podPlaying ? "⏸" : "▶";
          ppBtn.classList.toggle("play", podPlaying);
        }
      }
    }

    if (listEl) {
      const winSize = 120;
      const winStart = podQueue.length > winSize
        ? Math.max(0, Math.min(podQueue.length - winSize, podIdx - 40))
        : 0;
      const renderItems = podQueue.slice(winStart, winStart + winSize);

      listEl.innerHTML = renderItems.map((w, localIdx) => {
        const gIdx = winStart + localIdx;
        const badge = gIdx === podIdx ? (podPlaying ? "🔊" : "⏸") : w.level;
        return `
          <button class="pod-q-item ${gIdx === podIdx ? "playing" : ""}" data-pod-idx="${gIdx}">
            <div class="pod-q-left">
              <strong>${gIdx + 1}. ${esc(w.word)} ${w.ipa ? `<span style="font-weight:500;color:var(--muted);">${esc(w.ipa)}</span>` : ""}</strong>
              <span>${esc(w.def)}</span>
            </div>
            <div class="pod-q-right">${badge}</div>
          </button>`;
      }).join("");

      listEl.querySelectorAll("[data-pod-idx]").forEach((b) => {
        b.onclick = () => {
          podIdx = Number(b.dataset.podIdx);
          startPodcastPlay();
        };
      });

      const activeEl = listEl.querySelector(".pod-q-item.playing");
      if (activeEl && !$("podcastModal").classList.contains("hidden")) {
        activeEl.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }

  async function runPodcastTick(token) {
    if (!podPlaying || token !== podToken || !podQueue.length) return;
    if (podIdx >= podQueue.length) podIdx = 0;
    const item = podQueue[podIdx];
    const nextItem = podQueue[(podIdx + 1) % podQueue.length];
    preloadAudio([item.wordAudio, item.exAudio, nextItem ? nextItem.wordAudio : ""]);
    renderPodcastUi();

    await playAudio(item.wordAudio, null, item.word, { fromPodcast: true });
    if (!podPlaying || token !== podToken) return;

    if ((appState.filters.podMode || "both") === "both" && item.ex) {
      await new Promise((r) => { podTimer = setTimeout(r, 450); });
      if (!podPlaying || token !== podToken) return;
      await playAudio(item.exAudio, null, item.ex, { fromPodcast: true });
      if (!podPlaying || token !== podToken) return;
    }

    await new Promise((r) => { podTimer = setTimeout(r, 900); });
    if (!podPlaying || token !== podToken) return;

    podIdx = (podIdx + 1) % podQueue.length;
    runPodcastTick(token);
  }

  function startPodcastPlay() {
    if (!podQueue.length) rebuildPodQueue();
    if (!podQueue.length) {
      showBulletin("📻 No words in this Podcast filter yet!", "alert");
      return;
    }
    stopAutoShadow();
    clearTimeout(podTimer);
    podToken += 1;
    const myToken = podToken;
    podBarOpen = true;
    podPlaying = true;
    renderPodcastUi();
    runPodcastTick(myToken);
  }

  function pausePodcast() {
    podPlaying = false;
    podToken += 1;
    clearTimeout(podTimer);
    stopCurrentAudio();
    renderPodcastUi();
  }

  function closePodcastBar() {
    podPlaying = false;
    podBarOpen = false;
    podToken += 1;
    clearTimeout(podTimer);
    stopCurrentAudio();
    renderPodcastUi();
  }

  function renderPodSubMenu() {
    const row = $("podSubMenu");
    const f = appState.filters;
    syncFilterChipLabels("podFilterRow", "data-pfilter", f.podSkill, f.podPos, f.podUnit, podSubOpen, "▾");
    if (!row) return;

    if (!podSubOpen || ["STAR", "AGAIN", "LEECH"].includes(f.podSkill)) {
      row.classList.add("hidden");
      row.innerHTML = "";
      return;
    }

    const chipRow = $("podFilterRow");
    if (chipRow) row.style.top = `${chipRow.offsetTop + chipRow.offsetHeight + 4}px`;

    if (f.podSkill === "ALL") {
      row.classList.remove("hidden");
      row.innerHTML = POS_FILTERS.map((pf) => {
        const cnt = pf.key === "ALL"
          ? vocab.length
          : pf.key === "TRAP"
            ? vocab.filter((w) => isSpellingTrap(w.word)).length
            : vocab.filter((w) => matchesPosFilter(w, pf.key)).length;
        return `<button class="unit-chip ${pf.key === "ALL" ? "all-units" : ""} ${f.podPos === pf.key ? "active" : ""}" data-podpos="${esc(pf.key)}">${esc(pf.label)} (${cnt})</button>`;
      }).join("");

      row.querySelectorAll("[data-podpos]").forEach((b) => {
        b.onclick = () => {
          f.podPos = b.dataset.podpos;
          podSubOpen = false;
          saveAppState();
          renderPodSubMenu();
          rebuildPodQueue();
        };
      });
      return;
    }

    const units = meta.units[f.podSkill] || [];
    if (!units.length) {
      row.classList.add("hidden");
      row.innerHTML = "";
      return;
    }

    const totalInSkill = vocab.filter((w) => w.level === f.podSkill).length;
    row.classList.remove("hidden");
    row.innerHTML = [`<button class="unit-chip all-units ${f.podUnit === "ALL" ? "active" : ""}" data-podu="ALL">✨ All ${esc(f.podSkill)} (${totalInSkill})</button>`]
      .concat(
        units.map((u) => {
          const cnt = vocab.filter((w) => w.level === f.podSkill && w.unit === u).length;
          return `<button class="unit-chip ${f.podUnit === u ? "active" : ""}" data-podu="${esc(u)}">${esc(u)} (${cnt})</button>`;
        })
      )
      .join("");

    row.querySelectorAll("[data-podu]").forEach((b) => {
      b.onclick = () => {
        f.podUnit = b.dataset.podu;
        f.podUnitBySkill = f.podUnitBySkill || {};
        f.podUnitBySkill[f.podSkill] = f.podUnit;
        podSubOpen = false;
        saveAppState();
        renderPodSubMenu();
        rebuildPodQueue();
      };
    });
  }

  function closePodcastModal() {
    podSubOpen = false;
    renderPodSubMenu();
    $("podcastModal").classList.add("hidden");
  }

  function bindPodcastControls() {
    $("topPodcastBtn").onclick = () => {
      if (podBarOpen) closePodcastBar();
      else startPodcastPlay();
    };
    $("podPlayPauseBtn").onclick = () => (podPlaying ? pausePodcast() : startPodcastPlay());

    const openList = () => {
      renderPodSubMenu();
      renderPodcastUi();
      $("podcastModal").classList.remove("hidden");
      setTimeout(() => {
        const activeEl = $("podQueueList").querySelector(".pod-q-item.playing");
        if (activeEl) activeEl.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 60);
    };
    $("podOpenListBtn").onclick = openList;
    $("podInfoTap").onclick = openList;
    $("closePodcastModalBtn").onclick = closePodcastModal;
    if ($("podcastModal")) {
      $("podcastModal").addEventListener("click", (e) => {
        if (e.target === $("podcastModal")) closePodcastModal();
      });
    }

    const pfRow = $("podFilterRow");
    if (pfRow) {
      pfRow.querySelectorAll("[data-pfilter]").forEach((btn) => {
        btn.onclick = () => {
          const val = btn.dataset.pfilter;
          const isSub = btn.classList.contains("has-sub");
          const f = appState.filters;
          f.podUnitBySkill = f.podUnitBySkill || {};
          const alreadyActive = f.podSkill === val;

          if (isSub) {
            if (alreadyActive) {
              podSubOpen = !podSubOpen;
            } else {
              f.podSkill = val;
              f.podUnit = val === "ALL" ? "ALL" : (f.podUnitBySkill[val] || "ALL");
              podSubOpen = true;
              rebuildPodQueue();
            }
          } else {
            f.podSkill = val;
            f.podUnit = "ALL";
            podSubOpen = false;
            rebuildPodQueue();
          }
          saveAppState();
          renderPodSubMenu();
        };
      });
    }

    $("podModeSeg").querySelectorAll("[data-pmode]").forEach((b) => {
      b.onclick = () => {
        appState.filters.podMode = b.dataset.pmode === "word" ? "word" : "both";
        saveAppState();
        syncSegActive("podModeSeg", "data-pmode", appState.filters.podMode);
      };
    });
    $("podLenSeg").querySelectorAll("[data-plen]").forEach((b) => {
      b.onclick = () => {
        appState.filters.podLen = Number(b.dataset.plen) || 0;
        saveAppState();
        syncSegActive("podLenSeg", "data-plen", appState.filters.podLen);
        rebuildPodQueue();
      };
    });
    $("podShuffleBtn").onclick = () => {
      podQueue = shuffle(podQueue);
      podIdx = 0;
      renderPodcastUi();
    };
  }

  // ---------------- TAB 5: STUDY LOG, FORGETTING CURVE, HEATMAP & SETTINGS ----------------
  function openStudyHistoryModal() {
    const modal = $("historyModal");
    const body = $("historyModalBody");
    if (!modal || !body) return;
    modal.classList.remove("hidden");

    if (!appState.historyLog.length) {
      body.innerHTML = `<div class="empty-state">No review records yet—practise a card or play a mini-game to start your log!</div>`;
      return;
    }

    body.innerHTML = `<div class="history-list">${
      appState.historyLog.map((ev) => {
        const d = new Date(ev.ts);
        const timeStr = `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
        const srcLbl = ev.s === "flower" || ev.s === "care_quiz" ? "🌸 Care" : ev.s && ev.s.startsWith("game:") ? `🎮 ${ev.s.slice(5)}` : "🎤 Card";
        return `
          <div class="history-row">
            <div>
              <strong>${ev.q ? "✅" : "🔁"} ${esc(ev.w)}</strong>
              <span style="margin-left:6px;">${esc(srcLbl)}</span>
            </div>
            <span>${timeStr}</span>
          </div>`;
      }).join("")
    }</div>`;
  }

  function renderForgettingCurveCard() {
    const box = $("forgettingCurveBox");
    if (box) {
      box.innerHTML = `
        <svg class="fc-svg" viewBox="0 0 320 126" xmlns="http://www.w3.org/2000/svg">
          <line x1="28" y1="16" x2="28" y2="102" stroke="var(--border)" stroke-width="1.5" />
          <line x1="28" y1="102" x2="306" y2="102" stroke="var(--border)" stroke-width="1.5" />
          <line x1="28" y1="42" x2="306" y2="42" stroke="var(--muted)" stroke-width="1" stroke-dasharray="4 3" opacity="0.7" />
          <text x="4" y="45" font-size="8.5" font-weight="700" fill="var(--muted)">70%</text>
          <text x="4" y="21" font-size="8.5" font-weight="700" fill="var(--muted)">100</text>
          <path d="M 28 18 Q 52 72, 92 86 T 304 97" fill="none" stroke="var(--sk-speak)" stroke-width="2" stroke-dasharray="4 3" opacity="0.75" />
          <path d="M 28 18 Q 48 36, 74 42 L 74 18 Q 108 35, 138 42 L 138 18 Q 186 33, 222 42 L 222 18 Q 266 28, 304 34"
                fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
          <circle cx="74" cy="18" r="3.4" fill="var(--accent)" />
          <circle cx="138" cy="18" r="3.4" fill="var(--accent)" />
          <circle cx="222" cy="18" r="3.4" fill="var(--accent)" />
          <text x="24" y="116" font-size="8.5" font-weight="700" fill="var(--muted)">0d</text>
          <text x="68" y="116" font-size="8.5" font-weight="700" fill="var(--accent-ink)">🌿 1d</text>
          <text x="130" y="116" font-size="8.5" font-weight="700" fill="var(--accent-ink)">🌸 3d</text>
          <text x="212" y="116" font-size="8.5" font-weight="700" fill="var(--accent-ink)">🌳 7d</text>
          <text x="282" y="116" font-size="8.5" font-weight="700" fill="var(--accent-ink)">👑 15d</text>
        </svg>
      `;
    }

    const fadingCnt = getFadingWords().length;
    const trickyCnt = getTrickyWords().length;
    const deepCnt = vocab.filter((w) => getCardSrs(w.id).stage >= 3).length;

    if ($("fcDueBadge")) $("fcDueBadge").textContent = `${fadingCnt} fading`;
    if ($("fcFadingPill")) $("fcFadingPill").textContent = `⏳ Fading (<70%): ${fadingCnt}`;
    if ($("fcLeechPill")) $("fcLeechPill").textContent = `🩹 Tricky (2+ misses): ${trickyCnt}`;
    if ($("fcStrongPill")) $("fcStrongPill").textContent = `🌳 Deep Memory: ${deepCnt}`;
  }

  function renderStatsView() {
    const tKey = todayKey();
    const todayCnt = appState.daily[tKey] || 0;
    const masteredCnt = vocab.filter((w) => getCardSrs(w.id).status === "known").length;

    if ($("statStreak")) $("statStreak").textContent = String(calcStreak());
    if ($("statToday")) $("statToday").textContent = `${todayCnt}/${DAILY_GOAL}`;
    if ($("statMastered")) $("statMastered").textContent = String(masteredCnt);

    const grid = $("heatmapGrid");
    if (grid) {
      const cells = [];
      const now = nowMs();
      for (let i = 29; i >= 0; i--) {
        const k = todayKey(now - i * DAY_MS);
        const cnt = appState.daily[k] || 0;
        const lv = cnt >= DAILY_GOAL ? "l3" : cnt >= 6 ? "l2" : cnt >= 1 ? "l1" : "l0";
        cells.push(`<button class="hm-cell ${lv} ${i === 0 ? "today" : ""}" data-hdate="${k}" data-hcnt="${cnt}" aria-label="${k}: ${cnt}"></button>`);
      }
      grid.innerHTML = cells.join("");
      grid.querySelectorAll("[data-hdate]").forEach((c) => {
        c.onclick = () => {
          $("heatmapTip").textContent = `${c.dataset.hdate}: ${c.dataset.hcnt} cards`;
        };
      });
    }

    renderForgettingCurveCard();

    const barsEl = $("statsBars");
    if (barsEl) {
      const skills = meta.levels && meta.levels.length ? meta.levels : ["Listening", "Reading", "Writing", "Speaking"];
      barsEl.innerHTML = skills.map((sk) => {
        const inSk = vocab.filter((w) => w.level === sk);
        const done = inSk.filter((w) => getCardSrs(w.id).status === "known").length;
        const pct = inSk.length ? Math.round((done / inSk.length) * 100) : 0;
        return `
          <div>
            <div class="bar-item-top">
              <span>${esc(sk)}</span>
              <span>${done} / ${inSk.length} (${pct}%)</span>
            </div>
            <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          </div>`;
      }).join("");
    }
  }

  function bindStatsControls() {
    const wireSeg = (id, attr, prefKey, cb) => {
      const el = $(id);
      if (!el) return;
      el.querySelectorAll(`[${attr}]`).forEach((btn) => {
        btn.onclick = () => {
          const val = btn.getAttribute(attr);
          appState.prefs[prefKey] = prefKey === "catLimit" ? Number(val) : val;
          saveAppState();
          applyAllPrefs();
          if (cb) cb();
          playSfx("tap");
        };
      });
    };

    wireSeg("themeSeg", "data-theme", "theme");
    wireSeg("densitySeg", "data-density", "density");
    wireSeg("fontSeg", "data-font", "font");
    wireSeg("sfxSeg", "data-sfx", "sfx");
    wireSeg("handSeg", "data-hand", "hand");
    wireSeg("wordSizeSeg", "data-wsize", "wsize");
    wireSeg("exSizeSeg", "data-exsize", "exsize");
    wireSeg("badgeSizeSeg", "data-bsize", "bsize");
    wireSeg("hintSizeSeg", "data-hsize", "hsize");
    wireSeg("catLimitSeg", "data-catlim", "catLimit", () => {
      if (gardenBridge && gardenBridge.syncMaxCats) gardenBridge.syncMaxCats();
    });

    if ($("advControlsToggle")) {
      $("advControlsToggle").onclick = () => {
        const d = $("advControlsDrawer");
        const arr = $("advArrow");
        if (d) d.classList.toggle("hidden");
        if (arr && d) arr.classList.toggle("open", !d.classList.contains("hidden"));
      };
    }

    if ($("openHistoryBtn")) $("openHistoryBtn").onclick = openStudyHistoryModal;
    if ($("closeHistoryModalBtn")) $("closeHistoryModalBtn").onclick = () => $("historyModal").classList.add("hidden");
    if ($("historyModal")) {
      $("historyModal").addEventListener("click", (e) => {
        if (e.target === $("historyModal")) $("historyModal").classList.add("hidden");
      });
    }

    if ($("refreshAppBtn")) {
      $("refreshAppBtn").onclick = () => {
        playSfx("tap");
        try {
          const url = new URL(global.location.href);
          url.searchParams.set("v", String(Date.now()));
          global.location.replace(url.toString());
        } catch (_) {
          global.location.reload();
        }
      };
    }

    $("exportProgressBtn").onclick = async () => {
      const payload = JSON.stringify({
        v: 4,
        app: appState,
        garden: gardenBridge ? gardenBridge.exportState() : null,
      });
      try {
        await navigator.clipboard.writeText(payload);
        showBulletin("📋 Backup copied to clipboard! Paste into Notes to keep safe.", "info");
      } catch (_) {
        global.prompt("Copy your backup JSON below:", payload);
      }
    };

    $("importProgressBtn").onclick = async () => {
      let text = "";
      try {
        text = await navigator.clipboard.readText();
      } catch (_) {}
      if (!text || !text.trim().startsWith("{")) {
        text = global.prompt("Paste your backup JSON:") || "";
      }
      if (!text.trim()) return;
      try {
        const parsed = JSON.parse(text);
        if (parsed.app && typeof parsed.app === "object") {
          const def = defaultAppState();
          const a = parsed.app;
          appState = {
            srs: a.srs && typeof a.srs === "object" ? a.srs : {},
            starred: Array.isArray(a.starred) ? a.starred : [],
            daily: a.daily && typeof a.daily === "object" ? a.daily : {},
            kettle: typeof a.kettle === "number" ? a.kettle : 0,
            searchHistory: Array.isArray(a.searchHistory) ? a.searchHistory.slice(0, MAX_SEARCH_HIST) : [],
            historyLog: Array.isArray(a.historyLog) ? a.historyLog.slice(0, MAX_STUDY_LOG) : [],
            filters: sanitizeFilters(a.filters, def.filters),
            prefs: Object.assign({}, def.prefs, a.prefs || {}),
          };
          saveAppState();
          applyAllPrefs();
        }
        if (parsed.garden && gardenBridge) {
          gardenBridge.importState(parsed.garden);
        }
        lastVisibleDayKey = todayKey();
        renderSearchHistory();
        renderDictSubMenu();
        renderPracticeSubMenu();
        renderPodSubMenu();
        rebuildPracticeDeck(false);
        rebuildPodQueue();
        refreshViews();
        showBulletin("📥 Backup restored cleanly!", "info");
      } catch (_) {
        showBulletin("⚠️ Invalid backup JSON — nothing changed.", "alert");
      }
    };

    $("resetProgressBtn").onclick = () => {
      if (!global.confirm("Reset all Ebbinghaus SRS, streaks, and Tea Garden progress?")) return;
      localStorage.removeItem(APP_STORAGE_KEY);
      appState = defaultAppState();
      lastUrgentMsg = "";
      lastVisibleDayKey = todayKey();
      if (gardenBridge) gardenBridge.resetState();
      applyAllPrefs();
      renderSearchHistory();
      renderDictSubMenu();
      renderPracticeSubMenu();
      renderPodSubMenu();
      rebuildPracticeDeck(false);
      rebuildPodQueue();
      refreshViews();
      showBulletin("🔄 All progress reset cleanly.", "info");
    };
  }

  function refreshViews() {
    updateDueMixBadge();
    renderDictionary();
    renderPracticeCard();
    renderStatsView();
  }

  // ---------------- NAVIGATION, TOP BAR & QUICK SETTINGS ----------------
  function switchTab(tabName) {
    if (activeTab === "dict" && tabName !== "dict") {
      clearTempSearch();
    }

    activeTab = tabName;
    closeAllDropdowns();
    if (tabName !== "practice") {
      stopAutoShadow();
      if (isRecordingNow()) {
        try { mediaRecorder.stop(); } catch (_) {}
      }
    }

    document.querySelectorAll(".tab-view").forEach((s) => s.classList.remove("active"));
    const target = $(`view-${tabName}`);
    if (target) target.classList.add("active");

    document.querySelectorAll(".tab-scroll-body, .stats-tab").forEach((el) => el.scrollTo(0, 0));
    if ($("dictFilterDock")) $("dictFilterDock").classList.remove("collapsed");
    if ($("gameFilterDock")) $("gameFilterDock").classList.remove("collapsed");

    $("bottomNav").querySelectorAll(".nav-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tabName);
    });
    if ($("navSearchPill")) $("navSearchPill").classList.toggle("active", tabName === "dict");
    renderQuickDropState();

    if (gardenBridge) gardenBridge.setActive(tabName === "garden");
    if (tabName === "practice") renderPracticeCard();
    if (tabName === "games" && gardenBridge && gardenBridge.refreshGamesHub) gardenBridge.refreshGamesHub();
    if (tabName === "stats") renderStatsView();
    if (tabName === "garden") announceUrgentNews();
    playSfx("tap");
  }

  function bindNavigation() {
    $("bottomNav").querySelectorAll(".nav-btn").forEach((btn) => {
      btn.onclick = () => {
        switchTab(btn.dataset.tab);
      };
    });
  }

  function bindTopBar() {
    if ($("topQuickBtn")) {
      $("topQuickBtn").onclick = (e) => {
        e.stopPropagation();
        quickDropOpen = !quickDropOpen;
        syncQuickSettingsIcons();
        renderQuickDropState();
        playSfx("tap");
      };
    }

    if ($("qsSpeedBtn")) {
      $("qsSpeedBtn").onclick = () => {
        appState.prefs.speed = appState.prefs.speed === 1.0 ? 0.8 : 1.0;
        saveAppState();
        applyAllPrefs();
        playSfx("tap");
      };
    }

    if ($("qsNightBtn")) {
      $("qsNightBtn").onclick = () => {
        const cur = appState.prefs.theme;
        if (cur === "auto") appState.prefs.theme = "sage";
        else if (cur === "night") appState.prefs.theme = "auto";
        else appState.prefs.theme = "night";
        saveAppState();
        applyAllPrefs();
        playSfx("tap");
      };
    }

    if ($("qsHandBtn")) {
      $("qsHandBtn").onclick = () => {
        appState.prefs.hand = appState.prefs.hand === "left" ? "right" : "left";
        saveAppState();
        applyAllPrefs();
        playSfx("tap");
      };
    }

    if ($("qsSkinBtn")) {
      $("qsSkinBtn").onclick = () => {
        const skins = ["sage", "biscuit", "oxford", "night"];
        const eff = resolveTheme(appState.prefs.theme);
        const idx = skins.indexOf(eff);
        appState.prefs.theme = skins[(idx + 1) % skins.length];
        saveAppState();
        applyAllPrefs();
        playSfx("tap");
      };
    }

    if ($("qsSfxBtn")) {
      $("qsSfxBtn").onclick = () => {
        appState.prefs.sfx = appState.prefs.sfx === "off" ? "on" : "off";
        saveAppState();
        applyAllPrefs();
        playSfx("tap");
      };
    }

    if ($("qsStatsBtn")) {
      $("qsStatsBtn").onclick = () => {
        quickDropOpen = false;
        renderQuickDropState();
        switchTab("stats");
      };
    }

    $("bulletinBar").onclick = () => {
      clearTimeout(bulletinTimer);
      $("bulletinBar").classList.add("hidden");
    };
  }

  function bindInfoModals() {
    document.querySelectorAll(".info-dot-btn[data-info]").forEach((btn) => {
      btn.onclick = () => {
        const g = INFO_GUIDES[btn.dataset.info];
        if (!g) return;
        $("infoModalTitle").textContent = g.title;
        $("infoModalBody").innerHTML = g.rows
          .map(([ico, txt]) => `<div class="info-row"><b>${ico}</b><span>${esc(txt)}</span></div>`)
          .join("");
        $("infoModal").classList.remove("hidden");
      };
    });
    $("closeInfoModalBtn").onclick = () => $("infoModal").classList.add("hidden");
    if ($("infoModal")) {
      $("infoModal").addEventListener("click", (e) => {
        if (e.target === $("infoModal")) $("infoModal").classList.add("hidden");
      });
    }
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  global.AppAPI = {
    switchTab,
    getWords: () => vocab,
    getLevels: () => meta.levels || [],
    getUnits: (lv) => (meta.units && meta.units[lv]) || [],
    getStarredSet: () => new Set(appState.starred),
    getCardState: getCardSrs,
    getRetentionPct,
    getFadingWords,
    getTrickyWords,
    buildWordVariants,
    isSpellingTrap,
    formatCollapsedFilterLabel,
    getRandomWord: () => {
      const pool = vocab.filter((w) => w.wordAudio);
      return pool.length ? pool[Math.floor(Math.random() * pool.length)] : (vocab.length ? vocab[Math.floor(Math.random() * vocab.length)] : null);
    },
    isSfxEnabled: () => appState.prefs.sfx !== "off",
    getAudioContext: getOrCreateAudioCtx,
    isRecordingNow,
    isSpeechPlaying: () => Boolean(currentPlayingBtn || podPlaying || shadowRunning),
    playAudio,
    preloadAudio,
    playSfx,
    showBulletin,
    recordPractice,
    addKettlePoints,
    confetti,
    refreshViews,
    registerGardenBridge: (bridge) => {
      gardenBridge = bridge;
      if (activeTab === "garden" && bridge.setActive) bridge.setActive(true);
      const dot = $("gamesGiftDot");
      if (dot && bridge.hasPendingGifts) dot.classList.toggle("hidden", !bridge.hasPendingGifts());
      if (vocab.length && bridge.refreshGamesHub) bridge.refreshGamesHub();
      announceUrgentNews();
    },
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window);
