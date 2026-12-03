/* ==========================================================================
   garden.js — Tea Garden AI, Meal Windows, 5/5 Rescue, Music Box & Games (v5.0)
   2-Resource Economy (❤️/🌱) · Universal [🔊]/[💬] · 0-KB Web Audio Lullaby
   ========================================================================== */
;(function (global) {
  "use strict";

  const STORAGE_KEY = "ielts_tea_garden_v1";
  const FLOWER_TTL_MS = 48 * 3600 * 1000;
  const DAY_MS = 24 * 3600 * 1000;
  const DAILY_BONUS_MIN_RATIO = 0.7;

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

  const TIME_LABELS = {
    dawn: "🌄 Dawn Glow",
    sunrise: "🌅 Morning Mist",
    day: "☀️ Tea-Time Sunshine",
    sunset: "🌇 Golden Hour",
    dusk: "🌆 Twilight Lanterns",
    night: "🌙 Starry Night",
  };

  const RAIN_PHRASES = [
    "🌧️ Proper British drizzle! All the cats dashed under the tea porch.",
    "☔ It's chucking it down! Time to put the kettle on.",
    "🌧️ A spot of rain makes the Cotswold roses bloom brighter.",
    "🫖 Cozy teacup weather—cats are purring dry on the veranda!",
  ];

  const MEAL_WINDOWS = [
    { key: "morning", label: "Morning", ico: "🌅", nextLabel: "Afternoon" },
    { key: "afternoon", label: "Afternoon", ico: "☀️", nextLabel: "Evening" },
    { key: "evening", label: "Evening", ico: "🌙", nextLabel: "Morning" },
  ];

  // Gentle Cotswold Cottage Music-Box Lullaby (Hz, 0-KB Web Audio)
  const MUSIC_BOX_NOTES = [
    523.25, 659.25, 783.99, 659.25,
    587.33, 698.46, 880.0, 698.46,
    523.25, 659.25, 783.99, 987.77,
    880.0, 783.99, 659.25, 587.33,
  ];

  // 10 Distinct British Tea-Garden Cats
  const PET_CATALOG = [
    {
      id: "crumpet",
      name: "Crumpet",
      breed: "Calico Cat",
      trait: "Curious Scout",
      favToy: "tree",
      cost: 0,
      diary: [
        "Climbed the top trellis perch to supervise all the word-flower beds.",
        "Practised spelling 'accommodation' by tapping paws on the flagstones.",
        "Stalked a fluttering yellow butterfly past the lavender border.",
        "Curled up in the Fortnum tea crate while humming to the pond duck.",
        "Watched autumn leaves and blossom petals drift across the stone bridge.",
        "Knocked gently on the conservatory glass demanding an afternoon biscuit.",
      ],
    },
    {
      id: "earl_grey",
      name: "Earl Grey",
      breed: "British Shorthair",
      trait: "Posh & Gentle",
      favToy: "cushion",
      cost: 30,
      diary: [
        "Watched raindrops race down the cottage window while purring softly.",
        "Insists that afternoon tea is served promptly at four o'clock.",
        "Groomed his slate-blue coat neatly beside the porcelain teapot.",
        "Polite as ever—nodded at the pond frog before strolling across the bridge.",
        "Prefers studying Band 7.5 essay collocations from the tartan cushion.",
        "Paused to sniff the English roses and remind you to water thirsty sprouts.",
      ],
    },
    {
      id: "scone",
      name: "Scone",
      breed: "Ginger Tabby",
      trait: "Sunny Napper",
      favToy: "box",
      cost: 30,
      diary: [
        "Claimed the Fortnum tea crate and refused to budge for twenty minutes.",
        "Chased a drifting petal all the way across the arched bridge.",
        "Fell asleep tummy-up in the warm afternoon sunbeam by the steps.",
        "Tried to bat at a word bubble floating above the chamomile patch.",
        "Booped Crumpet's nose politely right in front of the shared milk bowl.",
        "Purred like a boiling kettle after enjoying Morning, Afternoon & Evening meals!",
      ],
    },
    {
      id: "darjeeling",
      name: "Darjeeling",
      breed: "Tuxedo Cat",
      trait: "Dapper Scholar",
      favToy: "yarn",
      cost: 30,
      diary: [
        "Groomed his crisp white waistcoat before inspecting your IELTS flashcards.",
        "Batted the wool yarn ball across the lawn like a tiny gentleman.",
        "Listened closely to British RP pronunciation beneath the porch lantern.",
        "Tracked down three tricky spelling words without dropping a single whisker.",
        "Sat upright beside the cake stand waiting for warm scones.",
        "Checked his reflection in the lilypad pond and approved wholeheartedly.",
      ],
    },
    {
      id: "chamomile",
      name: "Chamomile",
      breed: "Seal-Point Ragdoll",
      trait: "Dreamy Listener",
      favToy: "cushion",
      cost: 30,
      diary: [
        "Fell asleep beside the steaming porcelain teapot on the veranda.",
        "Blinked sapphire eyes slowly whenever the Garden Music Box chimed.",
        "Fluffed her chocolate-tipped tail while watching evening fireflies.",
        "Loves quiet twilight study sessions with a warm cup of herbal tea.",
        "Tucked herself onto the tartan cushion before the British drizzle hit.",
        "Memorised 'tranquil' and 'serene' purely through afternoon catnaps.",
      ],
    },
    {
      id: "oolong",
      name: "Oolong",
      breed: "Silver Mackerel Tabby",
      trait: "Nimble Sprinter",
      favToy: "yarn",
      cost: 30,
      diary: [
        "Zoomed across the stone bridge twice before morning mist cleared.",
        "Left tiny silver whiskers next to the blooming bluebell row.",
        "Practised rapid-fire Paraphrase Blitz jumps beside the yarn ball.",
        "Chased snowflakes and fireflies with unmatched athletic poise.",
        "Timed his sprints to match the 15-card Tea Kettle Brew countdown.",
        "Tried to catch the reflection of a shooting star in the pond.",
      ],
    },
    {
      id: "matcha",
      name: "Matcha",
      breed: "Scottish Fold",
      trait: "Fold-Ear Lounger",
      favToy: "cushion",
      cost: 30,
      diary: [
        "Tucked her folded ears down and kneaded the tartan cushion blissfully.",
        "Stared thoughtfully at the kettle steam rising above the porch table.",
        "Looks like a toasted rice bun whenever curled up for a nap.",
        "Celebrates every completed Mini-Game with two polite little ear wiggles.",
        "Watched the garden hedgehog waddle past the lower meadow stones.",
        "Always keeps one eye on the shared biscuit bowl just in case.",
      ],
    },
    {
      id: "biscuit",
      name: "Biscuit",
      breed: "Cinnamon Abyssinian",
      trait: "Sunbeam Sprinter",
      favToy: "box",
      cost: 30,
      diary: [
        "Leapt cleanly over the lavender border with tall alert ears.",
        "Peeked out of the Fortnum tea crate every time a butterfly drifted past.",
        "Loves crunching imaginary shortbread right next to the tea table.",
        "Found a hidden painted Easter egg tucked beside the willow roots!",
        "Taps out rhythms with her paws whenever Listening audio plays.",
        "First under the awning when drizzle starts—hates soggy ears!",
      ],
    },
    {
      id: "clotted_cream",
      name: "Clotted Cream",
      breed: "Odd-Eyed Persian",
      trait: "Royal Fluffball",
      favToy: "cushion",
      cost: 30,
      diary: [
        "Fluffed up her snowy ruff beside the milk bowl like a cloud.",
        "Blinked one sky-blue eye and one amber eye at the pond frog.",
        "Demands spotless flagstones—cheers loudly when you sweep messes!",
        "Looked extra snowy during winter snowfall along the cottage roof.",
        "Gracefully supervised your Band 7.5 Spelling Challenge.",
        "Prefers the softest spot beside the warm leaded window at night.",
      ],
    },
    {
      id: "pimms",
      name: "Pimms",
      breed: "Chocolate Bengal",
      trait: "Playful Pouncer",
      favToy: "tree",
      cost: 30,
      diary: [
        "Stalked the bouncing red yarn ball from the porch to the pond bridge.",
        "Booped noses politely with everyone crossing the garden path.",
        "Showed off his caramel rosettes by balancing on the trellis perch.",
        "Celebrated New Year sky sparkles with two tiny pounce hops!",
        "Can spot a wilting Word Flower from across the entire meadow.",
        "Loves fast-paced Sentence Builder puzzles before evening supper.",
      ],
    },
  ];

  const TOY_SHOP = [
    { key: "yarn", ico: "🧶", name: "Wool Yarn", cost: 0 },
    { key: "box", ico: "📦", name: "Tea Crate", cost: 0 },
    { key: "bowl", ico: "🥣", name: "Milk Bowl", cost: 0 },
    { key: "cushion", ico: "🛋️", name: "Cushion", cost: 6 },
    { key: "tree", ico: "🪜", name: "Trellis", cost: 10 },
  ];

  const FLOWER_SPECIES = [
    { key: "rose", ico: "🌹", name: "Rose" },
    { key: "chamomile", ico: "🌼", name: "Chamomile" },
    { key: "lavender", ico: "🪻", name: "Lavender" },
    { key: "bluebell", ico: "🔔", name: "Bluebell" },
    { key: "tulip", ico: "🌷", name: "Tulip" },
    { key: "camellia", ico: "🌺", name: "Camellia" },
  ];

  // Exclusive Daily Mission Channel (The ONLY way to earn 🌱 Seeds!)
  const MISSION_POOL = [
    {
      id: "game_champ",
      ico: "🎮",
      title: "IELTS Champion",
      desc: "Pass 3 mini-games (70%+ score)",
      target: 3,
      rewardText: "+2 ❤️ +2 🌱",
      grant: (s) => { s.hearts += 2; s.seeds += 2; },
    },
    {
      id: "word_rescue",
      ico: "🧠",
      title: "Active Recall",
      desc: "Practise or rescue 20 IELTS words",
      target: 20,
      rewardText: "+2 ❤️ +2 🌱",
      grant: (s) => { s.hearts += 2; s.seeds += 2; },
    },
    {
      id: "hard_mode",
      ico: "✍️",
      title: "Precision Mode",
      desc: "Play 2 rounds of Spelling or Sentence Builder",
      target: 2,
      rewardText: "+2 ❤️ +2 🌱",
      grant: (s) => { s.hearts += 2; s.seeds += 2; },
    },
  ];

  // Achievements reward Hearts + Wildlife Guests ONLY
  const ACHIEVEMENTS = [
    {
      id: "first_bloom",
      ico: "🌸",
      title: "First Word Bloom",
      desc: "Plant & water your first Ebbinghaus Word Flower.",
      rewardText: "+3 ❤️",
      check: (s) => (s.stats.flowersPlanted || 0) >= 1,
      grant: (s) => { s.hearts += 3; },
    },
    {
      id: "tea_party",
      ico: "🐸",
      title: "Pondside Purr Party",
      desc: "Have 2 or more cats roaming the garden together.",
      rewardText: "+4 ❤️ · Unlocks Pond Frog 🐸",
      check: (s) => s.activePets.length >= 2,
      grant: (s) => { s.hearts += 4; s.wildlife.frog = true; },
    },
    {
      id: "scholar_streak",
      ico: "🦔",
      title: "Band 7.5 Tactician",
      desc: "Complete 4 IELTS mini-game rounds.",
      rewardText: "+3 ❤️ · Unlocks Garden Hedgehog 🦔",
      check: (s) => (s.stats.gamesPlayed || 0) >= 4,
      grant: (s) => { s.hearts += 3; s.wildlife.hedgehog = true; },
    },
    {
      id: "star_catcher",
      ico: "🐇",
      title: "Starlight Wish",
      desc: "Tap a falling Shooting Star during Twilight/Night.",
      rewardText: "+4 ❤️ · Unlocks Meadow Bunny 🐇",
      check: (s) => (s.stats.starsCaught || 0) >= 1,
      grant: (s) => { s.hearts += 4; s.wildlife.bunny = true; },
    },
    {
      id: "spelling_ace",
      ico: "⌨️",
      title: "Spelling Bee Ace",
      desc: "Score 75%+ in the dedicated Spelling Challenge.",
      rewardText: "+3 ❤️",
      check: (s) => (s.stats.spellAces || 0) >= 1,
      grant: (s) => { s.hearts += 3; },
    },
    {
      id: "sparkle_caretaker",
      ico: "✨",
      title: "Royal Cat Host",
      desc: "Feed any cat all 3 daily meals for sparkle aura.",
      rewardText: "+4 ❤️",
      check: (s) => Object.values(s.petStates).some((p) => p.fedToday >= 3),
      grant: (s) => { s.hearts += 4; },
    },
    {
      id: "neat_gardener",
      ico: "🧹",
      title: "Spotless Veranda",
      desc: "Sweep 2 garden messes or boop cat noses 5×.",
      rewardText: "+3 ❤️",
      check: (s) => (s.stats.messesCleaned || 0) >= 2 || (s.stats.noseBoops || 0) >= 5,
      grant: (s) => { s.hearts += 3; },
    },
    {
      id: "daily_sweep_master",
      ico: "🫖",
      title: "Daily Sweep Master",
      desc: "Complete & claim all 3 Daily Missions in a single day.",
      rewardText: "+5 ❤️",
      check: (s) => (s.stats.sweepsCompleted || 0) >= 1,
      grant: (s) => { s.hearts += 5; },
    },
  ];

  // ---------------- STATE & PERSISTENCE ----------------
  function emptyMeals() {
    return { morning: false, afternoon: false, evening: false };
  }

  function countMeals(m) {
    if (!m) return 0;
    return (m.morning ? 1 : 0) + (m.afternoon ? 1 : 0) + (m.evening ? 1 : 0);
  }

  function getCurrentMealWindow() {
    const hr = new Date().getHours();
    if (hr >= 5 && hr < 12) return MEAL_WINDOWS[0];
    if (hr >= 12 && hr < 18) return MEAL_WINDOWS[1];
    return MEAL_WINDOWS[2];
  }

  function virtualNowMs(dayOffset) {
    return Date.now() + (dayOffset || 0) * DAY_MS;
  }

  function dayKeyFromMs(ms) {
    const d = new Date(ms);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function createDailyMissionsState(dayKey) {
    return {
      dayKey,
      ids: ["game_champ", "word_rescue", "hard_mode"],
      progress: {},
      claimed: {},
      gamesPlayedSet: [],
      sweepClaimed: false,
    };
  }

  function createDefaultState() {
    const today = dayKeyFromMs(Date.now());
    const petStates = {};
    PET_CATALOG.forEach((p) => {
      const starter = p.id === "crumpet";
      petStates[p.id] = {
        unlocked: starter,
        fedToday: 0,
        mealsToday: emptyMeals(),
        unfedDays: 0,
        sulking: false,
        cranky: false,
        hunger: starter ? 85 : 80,
        energy: 90,
        fun: 85,
      };
    });

    return {
      hearts: 0,
      seeds: 3,
      skyMode: "auto",
      rain: false,
      musicOn: true,
      dayOffset: 0,
      lastDayKey: today,
      dailyGames: { dayKey: today, cloze: false, para: false, listen: false, spell: false, sentence: false, catchup: false },
      dailyMissions: createDailyMissionsState(today),
      bowlMealsToday: emptyMeals(),
      unlockedPets: ["crumpet"],
      activePets: ["crumpet"],
      ownedToys: ["yarn", "box", "bowl"],
      petStates,
      plots: new Array(36).fill(null),
      messes: [],
      achievements: {},
      wildlife: { frog: false, hedgehog: false, bunny: false },
      gamePrefs: { skill: "ALL", pos: "ALL", unit: "ALL", unitBySkill: {} },
      stats: {
        gamesPlayed: 0,
        flowersPlanted: 0,
        petsFedTotal: 0,
        messesCleaned: 0,
        starsCaught: 0,
        noseBoops: 0,
        spellAces: 0,
        sweepsCompleted: 0,
      },
    };
  }

  let state = loadState();

  function loadState() {
    const def = createDefaultState();
    const validIds = new Set(PET_CATALOG.map((p) => p.id));
    const validMissionIds = new Set(MISSION_POOL.map((m) => m.id));
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      const merged = Object.assign({}, def, parsed);
      merged.musicOn = typeof parsed.musicOn === "boolean" ? parsed.musicOn : true;
      merged.bowlMealsToday = Object.assign(emptyMeals(), parsed.bowlMealsToday || {});
      merged.petStates = Object.assign({}, def.petStates, parsed.petStates || {});

      Object.keys(def.petStates).forEach((pid) => {
        const ps = Object.assign({}, def.petStates[pid], merged.petStates[pid] || {});
        if (ps.mealsToday && typeof ps.mealsToday === "object") {
          ps.mealsToday = Object.assign(emptyMeals(), ps.mealsToday);
        } else {
          ps.mealsToday = emptyMeals();
          if ((ps.fedToday || 0) >= 1) ps.mealsToday.morning = true;
          if ((ps.fedToday || 0) >= 2) ps.mealsToday.afternoon = true;
          if ((ps.fedToday || 0) >= 3) ps.mealsToday.evening = true;
        }
        ps.fedToday = countMeals(ps.mealsToday);
        merged.petStates[pid] = ps;
      });

      merged.dailyGames = Object.assign({}, def.dailyGames, parsed.dailyGames || {});
      merged.dailyMissions = Object.assign(
        {},
        createDailyMissionsState(merged.lastDayKey || def.lastDayKey),
        parsed.dailyMissions || {}
      );
      if (
        !Array.isArray(merged.dailyMissions.ids) ||
        merged.dailyMissions.ids.length !== 3 ||
        !merged.dailyMissions.ids.every((id) => validMissionIds.has(id))
      ) {
        merged.dailyMissions = createDailyMissionsState(merged.lastDayKey || def.lastDayKey);
      }
      if (!Array.isArray(merged.dailyMissions.gamesPlayedSet)) merged.dailyMissions.gamesPlayedSet = [];

      merged.wildlife = Object.assign({}, def.wildlife, parsed.wildlife || {});
      const gpRaw = parsed.gamePrefs && typeof parsed.gamePrefs === "object" ? parsed.gamePrefs : {};
      merged.gamePrefs = {
        skill: gpRaw.skill || "ALL",
        pos: gpRaw.pos || "ALL",
        unit: gpRaw.unit || "ALL",
        unitBySkill: gpRaw.unitBySkill && typeof gpRaw.unitBySkill === "object" ? Object.assign({}, gpRaw.unitBySkill) : {},
      };
      merged.stats = Object.assign({}, def.stats, parsed.stats || {});
      if (!Array.isArray(merged.plots) || merged.plots.length !== 36) merged.plots = new Array(36).fill(null);

      merged.unlockedPets = Array.isArray(merged.unlockedPets)
        ? merged.unlockedPets.filter((id) => validIds.has(id))
        : ["crumpet"];
      if (!merged.unlockedPets.length) merged.unlockedPets = ["crumpet"];

      merged.activePets = Array.isArray(merged.activePets)
        ? merged.activePets.filter((id) => validIds.has(id))
        : [merged.unlockedPets[0]];

      if (
        merged.unlockedPets.length === 1 &&
        merged.unlockedPets[0] === "earl_grey" &&
        (merged.stats.gamesPlayed || 0) === 0 &&
        (merged.stats.petsFedTotal || 0) === 0 &&
        merged.hearts === 0
      ) {
        merged.unlockedPets = ["crumpet"];
        merged.activePets = ["crumpet"];
        merged.petStates.crumpet.unlocked = true;
        merged.petStates.earl_grey.unlocked = false;
      }

      if (!Array.isArray(merged.ownedToys)) merged.ownedToys = ["yarn", "box", "bowl"];
      if (!Array.isArray(merged.messes)) merged.messes = [];
      return merged;
    } catch (_) {
      return def;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  // ---------------- RUNTIME GARDEN SIMULATION ----------------
  let isTabVisible = false;
  let rafId = null;
  let lastFrameMs = 0;
  let simTime = 0;
  let camX = 210;
  let fullscreen = false;
  let cachedVpW = 0;
  let cachedVpH = 0;
  let activePlotIdx = -1;

  const offscreen = document.createElement("canvas");
  let offCtx = null;
  const runtimePets = {};
  const shootingStar = { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, cooldown: 4 };
  const callouts = [];
  let calloutCooldown = 2.0;

  let gameSubOpen = false;
  let activeGame = null;
  let careQuizFails = 0;

  // 0-KB Web Audio Music Box runtime
  let musicTimer = null;
  let musicNoteIdx = 0;

  function $(id) {
    return document.getElementById(id);
  }

  function App() {
    return global.AppAPI || {};
  }

  function Art() {
    return global.TeaGardenArt;
  }

  function isTrapWord(word) {
    return App().isSpellingTrap ? App().isSpellingTrap(word) : false;
  }

  function getMaxActiveCats() {
    return App().getMaxActiveCats ? App().getMaxActiveCats() : 5;
  }

  function getEffectiveTimeOfDay() {
    if (state.skyMode && state.skyMode !== "auto") return state.skyMode;
    if (App().getThemeMode && App().getThemeMode() === "night") return "night";
    const hr = new Date().getHours();
    if (hr >= 5 && hr <= 6) return "dawn";
    if (hr >= 7 && hr <= 9) return "sunrise";
    if (hr >= 10 && hr <= 15) return "day";
    if (hr >= 16 && hr <= 17) return "sunset";
    if (hr >= 18 && hr <= 19) return "dusk";
    return "night";
  }

  // ---------------- 0-KB WEB AUDIO GARDEN MUSIC BOX ----------------
  function shouldMusicPlay() {
    if (!isTabVisible || document.hidden || !state.musicOn) return false;
    if (App().isSfxEnabled && !App().isSfxEnabled()) return false;
    if (App().isRecordingNow && App().isRecordingNow()) return false;
    if (App().isSpeechPlaying && App().isSpeechPlaying()) return false;
    const gm = $("gameModal");
    if (gm && !gm.classList.contains("hidden")) return false;
    return true;
  }

  function playMusicBoxNote() {
    if (!shouldMusicPlay()) return;
    const ctx = App().getAudioContext ? App().getAudioContext() : null;
    if (!ctx || ctx.state !== "running") return;

    try {
      const now = ctx.currentTime;
      const freq = MUSIC_BOX_NOTES[musicNoteIdx % MUSIC_BOX_NOTES.length];
      musicNoteIdx += 1;

      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      const overGain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(freq * 2, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.024, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0004, now + 0.62);

      overGain.gain.setValueAtTime(0.0001, now);
      overGain.gain.linearRampToValueAtTime(0.006, now + 0.01);
      overGain.gain.exponentialRampToValueAtTime(0.0002, now + 0.25);

      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 0.65);
      overtone.stop(now + 0.28);
    } catch (_) {}
  }

  function syncMusicBoxState(allowResumeCtx) {
    const btn = $("gardenMusicBtn");
    if (btn) {
      btn.textContent = state.musicOn ? "🎵" : "🔇";
      btn.classList.toggle("music-on", Boolean(state.musicOn));
    }

    if (!state.musicOn || !isTabVisible || document.hidden || (App().isSfxEnabled && !App().isSfxEnabled())) {
      if (musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
      }
      return;
    }

    const ctx = App().getAudioContext ? App().getAudioContext() : null;
    if (allowResumeCtx && ctx && ctx.state === "suspended" && !(App().isRecordingNow && App().isRecordingNow())) {
      ctx.resume().then(() => {
        if (!musicTimer && shouldMusicPlay()) {
          playMusicBoxNote();
          musicTimer = setInterval(playMusicBoxNote, 680);
        }
      }).catch(() => {});
    }

    if (!musicTimer) {
      if (ctx && ctx.state === "running") playMusicBoxNote();
      musicTimer = setInterval(playMusicBoxNote, 680);
    }
  }

  function ensureOffscreenReady() {
    if (!Art()) return false;
    const w = Art().WORLD_W * Art().PX;
    const h = Art().WORLD_H * Art().PX;
    if (!offCtx || offscreen.width !== w || offscreen.height !== h) {
      offscreen.width = w;
      offscreen.height = h;
      offCtx = offscreen.getContext("2d");
    }
    return Boolean(offCtx);
  }

  function ensureDailyMissions() {
    const curKey = dayKeyFromMs(virtualNowMs(state.dayOffset));
    const validIds = new Set(MISSION_POOL.map((m) => m.id));
    const hasValidIds =
      state.dailyMissions &&
      Array.isArray(state.dailyMissions.ids) &&
      state.dailyMissions.ids.length === 3 &&
      state.dailyMissions.ids.every((id) => validIds.has(id));
    if (!state.dailyMissions || state.dailyMissions.dayKey !== curKey || !hasValidIds) {
      state.dailyMissions = createDailyMissionsState(curKey);
      saveState();
    }
  }

  function countReadyClaims() {
    const dg = state.dailyGames || {};
    const pendingGames = ["cloze", "para", "listen", "spell", "sentence", "catchup"].filter((k) => !dg[k]).length;
    ensureDailyMissions();
    const dm = state.dailyMissions;
    const pendingMissions = dm.ids.filter((id) => !dm.claimed[id]).length;
    const sweepPending = dm.sweepClaimed ? 0 : 1;
    return pendingGames + pendingMissions + sweepPending;
  }

  function getUrgentNews() {
    const sulkingNames = [];
    const crankyNames = [];
    state.unlockedPets.forEach((pid) => {
      const ps = state.petStates[pid];
      const meta = PET_CATALOG.find((x) => x.id === pid);
      if (!ps || !meta) return;
      if (ps.sulking) sulkingNames.push(meta.name);
      else if (ps.cranky && state.activePets.includes(pid)) crankyNames.push(meta.name);
    });

    if (sulkingNames.length) {
      return {
        tone: "danger",
        text: `😿 ${sulkingNames.join(", ")} went home after 2 unfed days — pass a 5/5 challenge in 🐾 Cat House to bring back!`,
      };
    }
    if (crankyNames.length) {
      return {
        tone: "alert",
        text: `🍽️ ${crankyNames.join(", ")} is unhappy today! Tap to energize & feed with a 1-question quiz.`,
      };
    }

    const now = virtualNowMs(state.dayOffset);
    const wiltedFlowers = state.plots.filter((pl) => {
      if (!pl || pl.type !== "flower") return false;
      const ret = App().getRetentionPct ? App().getRetentionPct(pl.wordId) : null;
      return (pl.unwateredDays || 0) >= 1 || (ret !== null && ret < 70) || pl.expiresAtMs - now < 12 * 3600 * 1000;
    }).length;

    if (wiltedFlowers > 0) {
      return {
        tone: "alert",
        text: `🥀 ${wiltedFlowers} Word Flower${wiltedFlowers === 1 ? "" : "s"} wilted — tap to Heal with a 1-question quiz!`,
      };
    }

    if (state.rain) {
      return {
        tone: "info",
        text: RAIN_PHRASES[Math.floor(Math.random() * RAIN_PHRASES.length)],
      };
    }
    return null;
  }

  function syncDailyLifecycle() {
    reconcileCalendarDay();
    ensureDailyMissions();
    renderResourceBar();
    updateWeatherLabel();
    updateCheatClockBadge();
    refreshGamesHub();
  }

  function clearRuntimePets() {
    Object.keys(runtimePets).forEach((k) => delete runtimePets[k]);
  }

  function init() {
    bindUI();
    syncGameSkillChipLabels();
    reconcileCalendarDay();
    ensureDailyMissions();
    syncRuntimePets();
    renderResourceBar();
    updateWeatherLabel();
    updateCheatClockBadge();
    refreshGamesHub();
    syncMusicBoxState(false);
    checkAchievements(true);
    ensureOffscreenReady();

    const vp = $("gardenViewport");
    if (vp && typeof ResizeObserver !== "undefined") {
      new ResizeObserver(() => {
        syncViewportSize();
        if (isTabVisible && !document.hidden) renderFrame();
      }).observe(vp);
    } else {
      global.addEventListener("resize", () => {
        syncViewportSize();
        if (isTabVisible && !document.hidden) renderFrame();
      });
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        syncMusicBoxState(false);
      } else if (isTabVisible) {
        syncViewportSize();
        syncMusicBoxState(true);
        if (!rafId) {
          lastFrameMs = performance.now();
          rafId = requestAnimationFrame(loop);
        }
      }
    });

    if (App().registerGardenBridge) {
      App().registerGardenBridge({
        setActive,
        syncTheme: () => {
          updateWeatherLabel();
          syncMusicBoxState(false);
        },
        syncDailyLifecycle,
        refreshGamesHub,
        trackMissionEvent,
        syncMaxCats: () => {
          const cap = getMaxActiveCats();
          if (state.activePets.length > cap) {
            state.activePets = state.activePets.slice(0, cap);
            saveState();
          }
          syncRuntimePets();
          renderResourceBar();
        },
        getVirtualNowMs: () => virtualNowMs(state.dayOffset),
        getUrgentNews,
        grantKettleBonus: () => {
          state.hearts += 1;
          saveState();
          renderResourceBar();
          Object.values(runtimePets).forEach((rp) => {
            rp.boopTimer = 2.8;
            rp.action = "play";
          });
        },
        exportState: () => state,
        importState: (data) => {
          if (!data || typeof data !== "object") return;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
          state = loadState();
          callouts.length = 0;
          clearRuntimePets();
          reconcileCalendarDay();
          ensureDailyMissions();
          syncRuntimePets();
          renderResourceBar();
          updateWeatherLabel();
          updateCheatClockBadge();
          syncMusicBoxState(false);
          refreshGamesHub();
        },
        resetState: () => {
          localStorage.removeItem(STORAGE_KEY);
          state = createDefaultState();
          callouts.length = 0;
          clearRuntimePets();
          syncRuntimePets();
          renderResourceBar();
          updateWeatherLabel();
          updateCheatClockBadge();
          syncMusicBoxState(false);
          refreshGamesHub();
        },
        hasPendingGifts,
      });
    }
  }

  // ---------------- REALISTIC TAMAGOTCHI DAY LIFECYCLE ----------------
  function reconcileCalendarDay() {
    const todayKey = dayKeyFromMs(virtualNowMs(state.dayOffset));
    if (state.lastDayKey === todayKey) {
      pruneExpiredFlowers();
      return;
    }

    const oldDate = new Date(state.lastDayKey + "T00:00:00");
    const newDate = new Date(todayKey + "T00:00:00");
    const diffDays = Math.max(1, Math.min(14, Math.round((newDate - oldDate) / DAY_MS)));
    applyDayTransitions(diffDays, todayKey);
  }

  function applyDayTransitions(daysElapsed, newDayKey) {
    const sulkedNames = [];
    const crankyNames = [];
    let wiltedCount = 0;

    for (let d = 0; d < daysElapsed; d++) {
      state.unlockedPets.forEach((pid) => {
        const ps = state.petStates[pid];
        if (!ps || ps.sulking || !state.activePets.includes(pid)) return;

        if ((ps.fedToday || 0) <= 0) {
          ps.unfedDays = (ps.unfedDays || 0) + 1;
          ps.hunger = Math.max(10, ps.hunger - 35);
          ps.fun = Math.max(15, ps.fun - 25);
          ps.energy = Math.max(20, ps.energy - 25);
          ps.cranky = true;
          const petMeta = PET_CATALOG.find((x) => x.id === pid);

          if (state.messes.length < 6) {
            state.messes.push({
              id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              x: 185 + Math.floor(Math.random() * 255),
              y: 196 + Math.floor(Math.random() * 44),
            });
          }

          if (ps.unfedDays >= 2) {
            // 2-day neglect sends cat home until 5/5 random mini-game unlock!
            ps.sulking = true;
            ps.cranky = false;
            state.activePets = state.activePets.filter((id) => id !== pid);
            if (petMeta) sulkedNames.push(petMeta.name);
          } else if (petMeta) {
            crankyNames.push(petMeta.name);
          }
        } else {
          ps.unfedDays = 0;
          ps.cranky = false;
          ps.energy = Math.min(100, ps.energy + 25);
        }
        ps.fedToday = 0;
        ps.mealsToday = emptyMeals();
      });

      state.plots.forEach((pl) => {
        if (pl && pl.type === "flower") {
          if (pl.wateredToday) {
            if (pl.stage < 2) pl.stage = Math.min(2, pl.stage + 1);
            pl.unwateredDays = 0;
          } else {
            pl.unwateredDays = (pl.unwateredDays || 0) + 1;
            wiltedCount += 1;
          }
          pl.wateredToday = false;
        }
      });
    }

    state.lastDayKey = newDayKey;
    state.bowlMealsToday = emptyMeals();
    state.dailyGames = { dayKey: newDayKey, cloze: false, para: false, listen: false, spell: false, sentence: false, catchup: false };
    state.dailyMissions = createDailyMissionsState(newDayKey);
    state.rain = Math.random() < 0.30;
    pruneExpiredFlowers();
    saveState();
    syncRuntimePets();
    renderResourceBar();
    updateWeatherLabel();
    refreshGamesHub();

    if (App().refreshViews) App().refreshViews();

    if (sulkedNames.length && App().showBulletin) {
      App().showBulletin(
        `😿 ${sulkedNames.join(", ")} went home after 2 unfed days! Pass a 5/5 challenge in 🐾 Cat House to bring back.`,
        "danger"
      );
    } else if (crankyNames.length && App().showBulletin) {
      App().showBulletin(
        `🍽️ ${crankyNames[0]} is unhappy today! Tap to energize with a 1-question quiz.`,
        "alert"
      );
    } else if (wiltedCount > 0 && App().showBulletin) {
      App().showBulletin(
        `🥀 ${wiltedFlowersText(wiltedCount)} wilted overnight — tap to Heal with a 1-question quiz!`,
        "alert"
      );
    } else if (state.rain && App().showBulletin) {
      App().showBulletin(RAIN_PHRASES[Math.floor(Math.random() * RAIN_PHRASES.length)], "info");
    }
  }

  function wiltedFlowersText(cnt) {
    return `${cnt} Word Flower${cnt === 1 ? "" : "s"}`;
  }

  function pruneExpiredFlowers() {
    const now = virtualNowMs(state.dayOffset);
    let expired = 0;
    state.plots = state.plots.map((pl, idx) => {
      if (pl && pl.type === "flower" && now >= pl.expiresAtMs) {
        expired += 1;
        removeCalloutForPlot(idx);
        return null;
      }
      return pl;
    });
    if (expired > 0) saveState();
  }

  // ---------------- CAT AI (SMOOTH BRIDGE & STRICT WALL/POND BOUNDS) ----------------
  function clampPetToWalkable(rp) {
    if (!Art() || !Art().WALK_BOUNDS) return;
    const B = Art().WALK_BOUNDS;
    if (rp.x < B.minX) {
      if (rp.y >= 138 && rp.y <= 170) {
        rp.x = Math.max(122, rp.x);
        rp.y = Math.max(146, Math.min(162, rp.y));
      } else {
        rp.x = B.minX;
        rp.y = Math.max(B.minY, Math.min(B.maxY, rp.y));
      }
    } else {
      rp.x = Math.min(B.maxX, rp.x);
      rp.y = Math.max(B.minY, Math.min(B.maxY, rp.y));
      if (rp.x > B.porchMinX && rp.y < B.porchMinY) {
        rp.y = B.porchMinY;
      }
    }
  }

  function syncRuntimePets() {
    const cap = getMaxActiveCats();
    const activeIds = state.activePets.slice(0, cap);
    Object.keys(runtimePets).forEach((id) => {
      if (!activeIds.includes(id)) delete runtimePets[id];
    });

    activeIds.forEach((id, idx) => {
      if (!runtimePets[id]) {
        runtimePets[id] = {
          id,
          x: 215 + (idx % 5) * 44 + Math.random() * 14,
          y: 202 + (idx % 3) * 14,
          tx: 235 + Math.random() * 190,
          ty: 185 + Math.random() * 50,
          facing: idx % 2 === 0 ? 1 : -1,
          action: "walk",
          timer: 2 + Math.random() * 3,
          boopTimer: 0,
          seed: idx * 1.7 + 0.5,
          targetPlot: -1,
        };
      }
    });
  }

  function updatePetAI(dt) {
    if (!Art()) return;
    const ids = Object.keys(runtimePets);
    const ZONES = Art().ZONES;
    const GRID = Art().GRID;

    ids.forEach((id, idx) => {
      const rp = runtimePets[id];
      const ps = state.petStates[id] || {};
      rp.sparkle = (ps.fedToday || 0) >= 3;
      rp.cranky = Boolean(ps.cranky);
      if (rp.boopTimer > 0) rp.boopTimer = Math.max(0, rp.boopTimer - dt);

      if (state.rain) {
        const spot = ZONES.shelterSpots[idx % ZONES.shelterSpots.length];
        const dx = spot.x - rp.x;
        const dy = spot.y - rp.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 3) {
          rp.action = "walk";
          const spd = 42 * dt;
          rp.x += (dx / dist) * spd;
          rp.y += (dy / dist) * spd;
          rp.facing = dx >= 0 ? 1 : -1;
        } else {
          rp.action = ps.energy < 40 ? "sleep" : "sit";
          rp.facing = -1;
        }
        clampPetToWalkable(rp);
        return;
      }

      rp.timer -= dt;
      if (rp.action === "walk") {
        const dx = rp.tx - rp.x;
        const dy = rp.ty - rp.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 3 || rp.timer <= 0) {
          const plot = rp.targetPlot >= 0 ? state.plots[rp.targetPlot] : null;
          if (plot && plot.type === "toy") {
            if (plot.key === "box") {
              rp.action = "peek";
              rp.x = GRID.x0 + (rp.targetPlot % GRID.cols) * GRID.cw + 14;
              rp.y = GRID.y0 + Math.floor(rp.targetPlot / GRID.cols) * GRID.ch + 21;
            } else if (plot.key === "tree") {
              rp.action = "sit";
              rp.x = GRID.x0 + (rp.targetPlot % GRID.cols) * GRID.cw + 14;
              rp.y = GRID.y0 + Math.floor(rp.targetPlot / GRID.cols) * GRID.ch + 1;
            } else if (plot.key === "cushion") {
              rp.action = "sleep";
            } else {
              rp.action = "play";
            }
            rp.timer = 3.5 + Math.random() * 3.5;
          } else {
            rp.action = Math.random() < 0.35 ? "sleep" : "sit";
            rp.timer = 2.2 + Math.random() * 3.2;
          }
        } else {
          const speed = (rp.sparkle ? 32 : 24) * dt;
          rp.x += (dx / dist) * speed;
          rp.y += (dy / dist) * speed;
          rp.facing = dx >= 0 ? 1 : -1;
        }
      } else if (rp.timer <= 0) {
        rp.targetPlot = -1;
        const toySlots = [];
        state.plots.forEach((pl, pIdx) => {
          if (pl && pl.type === "toy") toySlots.push(pIdx);
        });

        if (toySlots.length && Math.random() < 0.55) {
          const chosen = toySlots[Math.floor(Math.random() * toySlots.length)];
          rp.targetPlot = chosen;
          const col = chosen % GRID.cols;
          const row = Math.floor(chosen / GRID.cols);
          rp.tx = GRID.x0 + col * GRID.cw + 14;
          rp.ty = GRID.y0 + row * GRID.ch + 23;
        } else {
          const zones = [
            [128, 152],
            [188 + Math.random() * 245, 196 + Math.random() * 44],
            [478 + Math.random() * 105, 192 + Math.random() * 26],
            [192 + Math.random() * 238, 130 + Math.random() * 90],
          ];
          const pick = zones[Math.floor(Math.random() * zones.length)];
          rp.tx = pick[0];
          rp.ty = pick[1];
        }
        rp.action = "walk";
        rp.timer = 5 + Math.random() * 4;
      }
      clampPetToWalkable(rp);
    });

    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = runtimePets[ids[i]];
        const b = runtimePets[ids[j]];
        if (a.boopTimer <= 0 && b.boopTimer <= 0 && Math.hypot(a.x - b.x, a.y - b.y) < 16) {
          a.boopTimer = 2.2;
          b.boopTimer = 2.2;
          state.stats.noseBoops = (state.stats.noseBoops || 0) + 1;
          saveState();
          checkAchievements();
        }
      }
    }
  }

  function removeCalloutForPlot(plotIdx) {
    for (let i = callouts.length - 1; i >= 0; i--) {
      if (callouts[i].plotIdx === plotIdx) callouts.splice(i, 1);
    }
  }

  function updateFlowerCallouts(dt) {
    for (let i = callouts.length - 1; i >= 0; i--) {
      const b = callouts[i];
      b.timer -= dt;
      if (b.timer <= 0) {
        callouts.splice(i, 1);
      } else if (b.timer > b.maxTimer - 0.4) {
        b.alpha = (b.maxTimer - b.timer) / 0.4;
      } else if (b.timer < 0.4) {
        b.alpha = b.timer / 0.4;
      } else {
        b.alpha = 0.96;
      }
    }

    if (callouts.length >= 3 || !Art()) return;
    calloutCooldown -= dt;
    if (calloutCooldown > 0) return;

    calloutCooldown = 3.6 + Math.random() * 2.8;
    const G = Art().GRID;
    const { sliceW } = getViewportSliceMetrics();
    const activeSlots = new Set(callouts.map((c) => c.plotIdx));
    const visibleCandidates = [];
    const allCandidates = [];

    state.plots.forEach((pl, idx) => {
      if (!pl || pl.type !== "flower" || activeSlots.has(idx)) return;
      const col = idx % G.cols;
      const fx = G.x0 + col * G.cw + 14;
      allCandidates.push(idx);
      if (fx >= camX + 24 && fx <= camX + sliceW - 24) {
        visibleCandidates.push(idx);
      }
    });

    const pool = visibleCandidates.length ? visibleCandidates : allCandidates;
    if (!pool.length) return;

    const chosenIdx = pool[Math.floor(Math.random() * pool.length)];
    const pl = state.plots[chosenIdx];
    const col = chosenIdx % G.cols;
    const row = Math.floor(chosenIdx / G.cols);
    callouts.push({
      plotIdx: chosenIdx,
      x: G.x0 + col * G.cw + 14,
      y: G.y0 + row * G.ch + 8,
      word: pl.word,
      def: pl.def,
      timer: 4.4,
      maxTimer: 4.4,
      alpha: 0.1,
    });
  }

  function updateShootingStar(dt) {
    const tod = getEffectiveTimeOfDay();
    if (tod !== "night" && tod !== "dusk") {
      shootingStar.active = false;
      return;
    }
    if (!shootingStar.active) {
      shootingStar.cooldown -= dt;
      if (shootingStar.cooldown <= 0) {
        shootingStar.active = true;
        shootingStar.x = 120 + Math.random() * 340;
        shootingStar.y = 10 + Math.random() * 24;
        shootingStar.vx = 95;
        shootingStar.vy = 28;
        shootingStar.life = 1.6;
      }
    } else {
      shootingStar.x += shootingStar.vx * dt;
      shootingStar.y += shootingStar.vy * dt;
      shootingStar.life -= dt;
      if (shootingStar.life <= 0) {
        shootingStar.active = false;
        shootingStar.cooldown = 6 + Math.random() * 8;
      }
    }
  }

  // ---------------- ZERO-REFLOW RENDER LOOP ----------------
  function syncViewportSize() {
    const vp = $("gardenViewport");
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    if (rect.width > 20 && rect.height > 20) {
      cachedVpW = rect.width;
      cachedVpH = rect.height;
    }
  }

  function setActive(active) {
    isTabVisible = Boolean(active);
    if (isTabVisible) {
      reconcileCalendarDay();
      ensureOffscreenReady();
      syncViewportSize();
      renderResourceBar();
      updateWeatherLabel();
      renderFrame();
      syncMusicBoxState(true);
      if (!rafId && !document.hidden) {
        lastFrameMs = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    } else {
      syncMusicBoxState(false);
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      closeGardenDrawer();
      if (fullscreen) toggleFullscreen(false);
    }
  }

  function loop(nowMs) {
    if (!isTabVisible || document.hidden) {
      rafId = null;
      return;
    }
    const dt = Math.min(0.08, Math.max(0.008, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;
    simTime += dt;

    updatePetAI(dt);
    updateFlowerCallouts(dt);
    updateShootingStar(dt);
    renderFrame();

    rafId = requestAnimationFrame(loop);
  }

  function getViewportSliceMetrics() {
    if (!Art()) return { sliceW: 240, maxCam: 400 };
    if (cachedVpW <= 20 || cachedVpH <= 20) syncViewportSize();
    const ratio = cachedVpW > 20 && cachedVpH > 20 ? cachedVpW / cachedVpH : 0.78;
    const worldH = Art().WORLD_H;
    const worldW = Art().WORLD_W;
    const sliceW = Math.max(160, Math.min(worldW, Math.round(worldH * ratio)));
    const maxCam = Math.max(0, worldW - sliceW);
    camX = Math.max(0, Math.min(maxCam, camX));
    return { sliceW, maxCam };
  }

  function renderFrame() {
    const canvas = $("gardenCanvas");
    if (!canvas || !ensureOffscreenReady() || !Art()) return;
    const { sliceW } = getViewportSliceMetrics();
    const PX = Art().PX;
    const targetW = sliceW * PX;
    const targetH = Art().WORLD_H * PX;

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const now = virtualNowMs(state.dayOffset);
    const curMeal = getCurrentMealWindow();
    const bowlFilled = Boolean(state.bowlMealsToday && state.bowlMealsToday[curMeal.key]);
    const activeToySlots = new Set(
      Object.values(runtimePets)
        .filter((p) => p.targetPlot >= 0 && p.action !== "walk")
        .map((p) => p.targetPlot)
    );

    const viewPlots = state.plots.map((pl, idx) => {
      if (!pl) return null;
      if (pl.type === "flower") {
        const ret = App().getRetentionPct ? App().getRetentionPct(pl.wordId) : null;
        const isWilting = (pl.unwateredDays || 0) >= 1 || (ret !== null && ret < 70) || pl.expiresAtMs - now < 12 * 3600 * 1000;
        return {
          type: "flower",
          species: pl.species,
          stage: pl.stage,
          wilting: isWilting,
        };
      }
      return {
        type: "toy",
        key: pl.key,
        inUse: activeToySlots.has(idx),
        filled: pl.key === "bowl" ? bowlFilled : false,
      };
    });

    try {
      Art().renderScene(offCtx, {
        time: simTime,
        virtualNowMs: now,
        timeOfDay: getEffectiveTimeOfDay(),
        rain: state.rain,
        shootingStar,
        plots: viewPlots,
        messes: state.messes,
        wildlife: state.wildlife,
        pets: Object.values(runtimePets),
        callouts,
      });

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(offscreen, Math.round(camX) * PX, 0, targetW, targetH, 0, 0, targetW, targetH);
    } catch (err) {
      if (global.console && console.error) console.error("TeaGarden render error:", err);
    }
  }

  // ---------------- MULTI-TOUCH SAFE CANVAS PAN & HIT-TESTING ----------------
  function bindCanvasControls() {
    const canvas = $("gardenCanvas");
    if (!canvas) return;
    let activePointerId = null;
    let moved = 0;
    let startX = 0;
    let startCam = 0;

    canvas.addEventListener("pointerdown", (e) => {
      syncMusicBoxState(true);
      if (activePointerId !== null) return;
      activePointerId = e.pointerId;
      moved = 0;
      startX = e.clientX;
      startCam = camX;
      syncViewportSize();
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    canvas.addEventListener("pointermove", (e) => {
      if (e.pointerId !== activePointerId) return;
      const { sliceW, maxCam } = getViewportSliceMetrics();
      const dxPx = e.clientX - startX;
      moved = Math.max(moved, Math.abs(dxPx));
      const worldPerPx = sliceW / Math.max(1, cachedVpW || 300);
      camX = Math.max(0, Math.min(maxCam, startCam - dxPx * worldPerPx));

      if (moved > 14) {
        const hint = $("panHintPill");
        if (hint) hint.style.opacity = "0";
      }
    });

    const endDrag = (e, allowTap) => {
      if (e.pointerId !== activePointerId) return;
      activePointerId = null;
      if (allowTap && moved < 9) handleCanvasTap(e.clientX, e.clientY);
    };
    canvas.addEventListener("pointerup", (e) => endDrag(e, true));
    canvas.addEventListener("pointercancel", (e) => endDrag(e, false));
    canvas.addEventListener("lostpointercapture", (e) => endDrag(e, false));
  }

  function handleCanvasTap(clientX, clientY) {
    const vp = $("gardenViewport") || $("gardenCanvas");
    if (!vp || !Art()) return;
    const rect = vp.getBoundingClientRect();
    if (rect.width > 20 && rect.height > 20) {
      cachedVpW = rect.width;
      cachedVpH = rect.height;
    }
    const { sliceW } = getViewportSliceMetrics();
    const wx = camX + ((clientX - rect.left) / Math.max(1, rect.width)) * sliceW;
    const wy = ((clientY - rect.top) / Math.max(1, rect.height)) * Art().WORLD_H;

    const hitBubble = callouts.find(
      (b) => Math.abs(wx - b.x) <= 44 && wy >= b.y - 26 && wy <= b.y - 2
    );
    if (hitBubble) {
      const pl = state.plots[hitBubble.plotIdx];
      if (pl && pl.type === "flower") {
        const wordObj = (App().getWords ? App().getWords() : []).find((w) => w.id === pl.wordId);
        if (wordObj && App().playAudio) App().playAudio(wordObj.wordAudio, null, wordObj.word);
        openPlotDrawer(hitBubble.plotIdx);
        return;
      }
    }

    if (shootingStar.active && Math.hypot(wx - shootingStar.x, wy - shootingStar.y) < 28) {
      shootingStar.active = false;
      shootingStar.cooldown = 7;
      state.hearts += 1;
      state.stats.starsCaught = (state.stats.starsCaught || 0) + 1;
      saveState();
      renderResourceBar();
      checkAchievements();
      if (App().playSfx) App().playSfx("levelup");
      if (App().confetti) App().confetti();
      if (App().showBulletin) App().showBulletin("🌠 Wish granted! Caught a shooting star (+1 ❤️).", "info");
      return;
    }

    const messIdx = state.messes.findIndex((m) => Math.hypot(wx - m.x, wy - m.y) < 16);
    if (messIdx >= 0) {
      sweepMessAt(messIdx);
      return;
    }

    const petHits = Object.values(runtimePets)
      .filter((p) => Math.abs(wx - p.x) < 18 && wy >= p.y - 24 && wy <= p.y + 8)
      .sort((a, b) => b.y - a.y);
    if (petHits.length) {
      if (App().playSfx) App().playSfx("purr");
      openPetInspectDrawer(petHits[0].id);
      return;
    }

    const G = Art().GRID;
    if (wx >= G.x0 && wx < G.x0 + G.cols * G.cw && wy >= G.y0 && wy < G.y0 + G.rows * G.ch) {
      const col = Math.floor((wx - G.x0) / G.cw);
      const row = Math.floor((wy - G.y0) / G.ch);
      const idx = row * G.cols + col;
      if (App().playSfx) App().playSfx("tap");
      openPlotDrawer(idx);
      return;
    }

    closeGardenDrawer();
  }

  // ---------------- IN-GARDEN 1-QUESTION CARE QUIZ WITH UNIVERSAL [🔊]/[💬] ----------------
  function generateQuizPool() {
    const all = App().getWords ? App().getWords() : [];
    const fading = App().getFadingWords ? App().getFadingWords() : [];
    const tricky = App().getTrickyWords ? App().getTrickyWords() : [];
    let pool = [...fading, ...tricky];
    if (pool.length < 5) pool = pool.concat(shuffle(all));
    return pool;
  }

  function startCareQuiz(actionTitle, onSuccess, warningMsg = "", resetFails = true, preferredWordObj = null) {
    if (resetFails) careQuizFails = 0;
    const panel = $("gardenPanel");
    if (!panel) return;
    activePlotIdx = -1;
    panel.classList.remove("hidden");

    const all = App().getWords ? App().getWords() : [];
    const pool = generateQuizPool();
    if (!pool.length) return onSuccess();

    const item = preferredWordObj && resetFails
      ? preferredWordObj
      : pool[Math.floor(Math.random() * Math.min(25, pool.length))];
    const isAudio = !preferredWordObj && item.wordAudio && Math.random() > 0.55;
    const dists = pickDistractors(item, all, 2, null, (w) => (isAudio ? w.word : w.def));
    if (dists.length < 2) return onSuccess();
    const choices = shuffle([item, ...dists]);

    const qHtml = isAudio
      ? `<div class="care-audio-row">
           <button class="audio-btn primary" id="cqAudioBtn" style="flex:1;">🔊 Play Word</button>
         </div>
         <div style="font-size:0.74rem;color:var(--muted);font-weight:700;">Hear carefully &amp; pick the exact word:</div>`
      : `<div class="care-quiz-word">
           <div><strong style="font-size:1.04rem;">${esc(item.word)}</strong> ${item.ipa ? `<span class="ipa-part">${esc(item.ipa)}</span>` : ""}</div>
           <div style="display:flex;gap:4px;">
             <button class="gp-bubble-btn ico" id="cqAudioBtn" aria-label="Play word">🔊</button>
             ${item.ex ? `<button class="gp-bubble-btn ico" id="cqExBtn" aria-label="Play sentence">💬</button>` : ""}
           </div>
         </div>`;

    panel.innerHTML = `
      <div class="gp-bubble-bar">
        <span class="care-quiz-badge">${esc(actionTitle)} · Try ${Math.min(3, careQuizFails + 1)}/3</span>
        <button class="care-swap-btn" id="cqSwapBtn">🔄 Change</button>
        <span class="gp-bubble-spacer"></span>
        <button class="gp-close" id="gpCloseBtn" aria-label="Close">✕</button>
      </div>
      <div class="care-quiz-box">
        ${warningMsg ? `<div class="care-quiz-msg warn" style="margin-top:0;margin-bottom:7px;">${warningMsg}</div>` : ""}
        ${qHtml}
        <div class="garden-recall-opts">
          ${choices.map((c) => `
            <button class="garden-recall-opt" data-cq-id="${c.id}">
              ${isAudio ? esc(c.word) : esc(c.def)}${!isAudio && c.para ? ` · ${esc(c.para)}` : ""}
            </button>
          `).join("")}
        </div>
      </div>
    `;

    $("gpCloseBtn").onclick = closeGardenDrawer;
    $("cqSwapBtn").onclick = () => startCareQuiz(actionTitle, onSuccess, "", false, null);

    if ($("cqAudioBtn")) {
      const triggerPlay = () => App().playAudio && App().playAudio(item.wordAudio, $("cqAudioBtn"), item.word);
      $("cqAudioBtn").onclick = triggerPlay;
      if (isAudio) setTimeout(triggerPlay, 50);
    }
    if ($("cqExBtn")) {
      $("cqExBtn").onclick = () => App().playAudio && App().playAudio(item.exAudio, $("cqExBtn"), item.ex);
    }

    panel.querySelectorAll("[data-cq-id]").forEach((btn) => {
      btn.onclick = () => {
        const pickedId = btn.dataset.cqId;
        const ok = pickedId === item.id;

        panel.querySelectorAll("[data-cq-id]").forEach((b) => {
          b.disabled = true;
          if (b.dataset.cqId === item.id) b.classList.add("correct");
          else if (b === btn && !ok) b.classList.add("wrong");
        });

        if (ok) {
          if (App().recordPractice) App().recordPractice(item.id, "good", "care_quiz");
          if (App().playSfx) App().playSfx("good");
          setTimeout(() => {
            onSuccess();
          }, 520);
        } else {
          if (App().recordPractice) App().recordPractice(item.id, "again", "care_quiz");
          if (App().playSfx) App().playSfx("bad");
          careQuizFails += 1;
          if (careQuizFails >= 3) {
            const msgEl = document.createElement("div");
            msgEl.className = "care-quiz-msg";
            msgEl.innerHTML = "💪 Don't give up — keep studying! Completed with love!";
            panel.querySelector(".care-quiz-box").appendChild(msgEl);
            if (App().playSfx) App().playSfx("levelup");
            setTimeout(() => {
              onSuccess();
            }, 1150);
          } else {
            setTimeout(() => {
              if (!$("gardenPanel").classList.contains("hidden")) {
                startCareQuiz(
                  actionTitle,
                  onSuccess,
                  `❌ Answer: <b>${esc(isAudio ? item.word : item.def)}</b>. Try this fresh one:`,
                  false,
                  null
                );
              }
            }, 1100);
          }
        }
      };
    });
  }

  // ---------------- IN-GARDEN OVERLAYS: FLOWERS, MEAL BOWL, CATS & POSTCARD ----------------
  function closeGardenDrawer() {
    activePlotIdx = -1;
    const panel = $("gardenPanel");
    if (panel) panel.classList.add("hidden");
  }

  function openPostcardOverlay() {
    const panel = $("gardenPanel");
    if (!panel) return;
    const w = App().getRandomWord ? App().getRandomWord() : null;
    if (!w) {
      if (App().showBulletin) App().showBulletin("💌 Mailbox empty — load vocab.json first!", "alert");
      return;
    }

    activePlotIdx = -1;
    panel.classList.remove("hidden");

    panel.innerHTML = `
      <div class="gp-bubble-bar">
        <button class="gp-bubble-btn primary" id="pcPlayWordBtn">🔊 Listen</button>
        ${w.ex ? `<button class="gp-bubble-btn ico" id="pcPlayExBtn" aria-label="Play sentence">💬</button>` : ""}
        <button class="gp-bubble-btn" id="pcNextBtn">🎲 Next</button>
        <span class="gp-bubble-spacer"></span>
        <button class="gp-close" id="gpCloseBtn" aria-label="Close">✕</button>
      </div>
      <div style="background:var(--bg-soft);border:1px solid var(--border);border-radius:12px;padding:8px 10px;">
        <div style="display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;">
          <span style="font-size:0.86rem;">💌</span>
          <strong style="font-size:1.05rem;">${esc(w.word)}</strong>
          ${w.ipa ? `<span class="ipa-part">${esc(w.ipa)}</span>` : ""}
          <span class="lvl-pill ${esc(w.level)}">${esc(w.level)}</span>
        </div>
        <div style="font-size:0.84rem;font-weight:700;color:var(--ink-2);margin-top:3px;">${esc(w.def)}</div>
        ${w.para ? `<div class="para-line" style="margin-top:4px;">⇄ ${esc(w.para)}</div>` : ""}
        ${w.ex ? `<div style="font-size:0.78rem;color:var(--muted);margin-top:5px;line-height:1.38;">${esc(w.ex)}</div>` : ""}
      </div>
    `;

    $("gpCloseBtn").onclick = closeGardenDrawer;
    $("pcPlayWordBtn").onclick = () => App().playAudio && App().playAudio(w.wordAudio, $("pcPlayWordBtn"), w.word);
    if ($("pcPlayExBtn")) $("pcPlayExBtn").onclick = () => App().playAudio && App().playAudio(w.exAudio, $("pcPlayExBtn"), w.ex);
    $("pcNextBtn").onclick = openPostcardOverlay;

    if (App().playAudio) App().playAudio(w.wordAudio, $("pcPlayWordBtn"), w.word);
  }

  function openPlotDrawer(idx) {
    const panel = $("gardenPanel");
    if (!panel) return;
    activePlotIdx = idx;
    panel.classList.remove("hidden");
    const plot = state.plots[idx];

    if (!plot) {
      const spHtml = FLOWER_SPECIES.map((sp) => `
        <button class="plant-opt" data-plant-species="${sp.key}" ${state.seeds < 1 ? "disabled" : ""}>
          <span class="p-ico">${sp.ico}</span>
          <span>${sp.name}</span>
          <span class="p-cost">1 🌱</span>
        </button>
      `).join("");

      const toyHtml = TOY_SHOP.map((t) => {
        const owned = state.ownedToys.includes(t.key);
        const canAfford = owned || state.hearts >= t.cost;
        return `
          <button class="plant-opt" data-place-toy="${t.key}" ${!canAfford ? "disabled" : ""}>
            <span class="p-ico">${t.ico}</span>
            <span>${t.name}</span>
            <span class="p-cost">${owned ? "Free" : `${t.cost} ❤️`}</span>
          </button>
        `;
      }).join("");

      panel.innerHTML = `
        <div class="gp-head">
          <span class="gp-title">🌱 Plot #${idx + 1} · Plant Seed or Toy</span>
          <button class="gp-close" id="gpCloseBtn" aria-label="Close">✕</button>
        </div>
        <div class="plant-shop-grid" style="margin-bottom:7px;">${spHtml}</div>
        <div style="font-size:0.7rem;font-weight:800;color:var(--muted);margin-bottom:4px;">Cat Toys (permanent):</div>
        <div class="plant-shop-grid">${toyHtml}</div>
      `;

      $("gpCloseBtn").onclick = closeGardenDrawer;
      panel.querySelectorAll("[data-plant-species]").forEach((btn) => {
        btn.onclick = () => plantWordFlower(idx, btn.dataset.plantSpecies);
      });
      panel.querySelectorAll("[data-place-toy]").forEach((btn) => {
        btn.onclick = () => placeToy(idx, btn.dataset.placeToy);
      });
      return;
    }

    if (plot.type === "flower") {
      const sp = FLOWER_SPECIES.find((x) => x.key === plot.species) || FLOWER_SPECIES[0];
      const now = virtualNowMs(state.dayOffset);
      const remMs = Math.max(0, plot.expiresAtMs - now);
      const remHrs = Math.floor(remMs / 3600000);
      const remStr = remHrs >= 24 ? `${Math.floor(remHrs / 24)}d ${remHrs % 24}h` : `${remHrs}h`;
      const allWords = App().getWords ? App().getWords() : [];
      const wordObj = allWords.find((w) => w.id === plot.wordId);
      const ret = App().getRetentionPct ? App().getRetentionPct(plot.wordId) : null;
      const isWilted = (plot.unwateredDays || 0) >= 1;
      const needsBoost = isWilted || plot.stage < 2 || (ret !== null && ret < 80);

      panel.innerHTML = `
        <div class="gp-bubble-bar">
          ${needsBoost
            ? `<button class="gp-bubble-btn primary" id="waterFlowerBtn">${isWilted ? "🥀 Heal" : "💧 Water"}</button>`
            : `<button class="gp-bubble-btn" disabled>🌸 Bloomed</button>`}
          ${wordObj ? `<button class="gp-bubble-btn ico" id="flAudioBtn" aria-label="Play word">🔊</button>` : ""}
          ${wordObj && wordObj.ex ? `<button class="gp-bubble-btn ico" id="flExBtn" aria-label="Play sentence">💬</button>` : ""}
          <button class="gp-bubble-btn ico danger" id="clearPlotBtn" aria-label="Remove flower">🗑️</button>
          <span class="gp-bubble-spacer"></span>
          <button class="gp-close" id="gpCloseBtn" aria-label="Close">✕</button>
        </div>
        <div style="background:var(--bg-soft);border:1px solid var(--border);border-radius:12px;padding:8px 10px;">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-bottom:2px;">
            <span>${isWilted ? "🥀" : sp.ico}</span>
            <strong style="font-size:1.05rem;">${esc(plot.word)}</strong>
            ${wordObj && wordObj.ipa ? `<span class="ipa-part">${esc(wordObj.ipa)}</span>` : ""}
            <span class="flower-timer-pill">⏳ ${remStr}</span>
            ${ret !== null ? `<span class="mem-pill ${ret < 55 ? "danger" : ret < 75 ? "warn" : ""}">🧠 ${ret}%</span>` : ""}
          </div>
          <div style="font-size:0.84rem;font-weight:700;color:var(--ink-2);">${esc(plot.def)}</div>
          ${wordObj && wordObj.para ? `<div class="para-line" style="margin-top:4px;">⇄ ${esc(wordObj.para)}</div>` : ""}
        </div>
      `;

      $("gpCloseBtn").onclick = closeGardenDrawer;
      if ($("flAudioBtn") && wordObj) {
        $("flAudioBtn").onclick = () => App().playAudio(wordObj.wordAudio, $("flAudioBtn"), wordObj.word);
      }
      if ($("flExBtn") && wordObj) {
        $("flExBtn").onclick = () => App().playAudio(wordObj.exAudio, $("flExBtn"), wordObj.ex);
      }
      if (needsBoost && $("waterFlowerBtn")) {
        $("waterFlowerBtn").onclick = () => {
          startCareQuiz((isWilted ? "🥀 Heal " : "💧 Water ") + plot.word, () => {
            waterFlower(idx);
          }, "", true, wordObj || null);
        };
      }
      $("clearPlotBtn").onclick = () => {
        state.plots[idx] = null;
        removeCalloutForPlot(idx);
        saveState();
        closeGardenDrawer();
      };
      return;
    }

    if (plot.type === "toy") {
      const toy = TOY_SHOP.find((t) => t.key === plot.key) || TOY_SHOP[0];
      if (plot.key === "bowl") {
        const meal = getCurrentMealWindow();
        const filled = Boolean(state.bowlMealsToday && state.bowlMealsToday[meal.key]);
        const mealPips = MEAL_WINDOWS.map((m) => {
          const ok = state.bowlMealsToday && state.bowlMealsToday[m.key];
          return `<span class="feed-pip ${ok ? "filled" : ""}" title="${m.label}">${m.ico}</span>`;
        }).join("");

        panel.innerHTML = `
          <div class="gp-bubble-bar">
            <button class="gp-bubble-btn primary" id="fillBowlBtn" ${filled ? "disabled" : ""}>
              ${filled ? `${meal.ico} Bowl Full!` : `${meal.ico} Fill ${meal.label}`}
            </button>
            <button class="gp-bubble-btn" id="packToyBtn">📦 Pick Up</button>
            <span class="gp-bubble-spacer"></span>
            <button class="gp-close" id="gpCloseBtn" aria-label="Close">✕</button>
          </div>
          <div style="background:var(--bg-soft);border:1px solid var(--border);border-radius:12px;padding:8px 10px;">
            <div style="font-weight:800;font-size:0.86rem;">🥣 Shared Milk &amp; Biscuit Bowl <span class="feed-pips">${mealPips}</span></div>
            <div style="font-size:0.76rem;color:var(--muted);margin-top:3px;">
              ${filled
                ? `All roaming cats enjoyed ${meal.label}! Next window: ${meal.nextLabel}.`
                : `Pass a 1-question quiz to serve ${meal.label} for ALL roaming cats at once!`}
            </div>
          </div>
        `;
        $("gpCloseBtn").onclick = closeGardenDrawer;
        if (!filled && $("fillBowlBtn")) {
          $("fillBowlBtn").onclick = () => {
            startCareQuiz(`${meal.ico} Serve ${meal.label} Bowl`, () => {
              fillSharedBowl(idx, meal);
            });
          };
        }
        $("packToyBtn").onclick = () => {
          state.plots[idx] = null;
          saveState();
          closeGardenDrawer();
        };
        return;
      }

      panel.innerHTML = `
        <div class="gp-bubble-bar">
          <button class="gp-bubble-btn" id="packToyBtn">📦 Pick Up Toy</button>
          <span class="gp-bubble-spacer"></span>
          <button class="gp-close" id="gpCloseBtn" aria-label="Close">✕</button>
        </div>
        <div style="font-size:0.82rem;font-weight:700;color:var(--ink-2);">
          ${toy.ico} ${toy.name} — Cats love visiting this cozy spot!
        </div>
      `;
      $("gpCloseBtn").onclick = closeGardenDrawer;
      $("packToyBtn").onclick = () => {
        state.plots[idx] = null;
        saveState();
        closeGardenDrawer();
      };
    }
  }

  function plantWordFlower(idx, speciesKey) {
    if (state.seeds < 1) return;
    const allWords = App().getWords ? App().getWords() : [];
    const fading = App().getFadingWords ? App().getFadingWords() : [];
    const tricky = App().getTrickyWords ? App().getTrickyWords() : [];
    const smartPool = fading.length ? fading : tricky.length ? tricky : allWords;

    const chosen = smartPool.length
      ? smartPool[Math.floor(Math.random() * smartPool.length)]
      : { id: "demo", word: "serene", def: "宁静的；恬静的" };

    const now = virtualNowMs(state.dayOffset);
    state.seeds -= 1;
    state.plots[idx] = {
      type: "flower",
      species: speciesKey,
      wordId: chosen.id,
      word: chosen.word,
      def: chosen.def,
      stage: 0,
      wateredToday: false,
      unwateredDays: 0,
      plantedDayMs: now,
      expiresAtMs: now + FLOWER_TTL_MS,
    };
    state.stats.flowersPlanted = (state.stats.flowersPlanted || 0) + 1;
    saveState();
    renderResourceBar();
    checkAchievements();
    if (App().playSfx) App().playSfx("plant");
    openPlotDrawer(idx);
  }

  function waterFlower(idx) {
    const pl = state.plots[idx];
    if (!pl || pl.type !== "flower") return;
    pl.stage = 2;
    pl.wateredToday = true;
    pl.unwateredDays = 0;
    pl.expiresAtMs = virtualNowMs(state.dayOffset) + FLOWER_TTL_MS;
    saveState();
    renderResourceBar();
    checkAchievements();
    if (App().refreshViews) App().refreshViews();
    if (App().playSfx) App().playSfx("water");
    openPlotDrawer(idx);
  }

  function fillSharedBowl(idx, meal) {
    state.bowlMealsToday = state.bowlMealsToday || emptyMeals();
    state.bowlMealsToday[meal.key] = true;
    let fedAny = 0;
    state.activePets.forEach((pid) => {
      const ps = state.petStates[pid];
      if (!ps) return;
      ps.mealsToday = ps.mealsToday || emptyMeals();
      if (!ps.mealsToday[meal.key]) {
        ps.mealsToday[meal.key] = true;
        ps.fedToday = countMeals(ps.mealsToday);
        ps.unfedDays = 0;
        ps.cranky = false;
        ps.hunger = Math.min(100, ps.hunger + 35);
        ps.energy = Math.min(100, ps.energy + 20);
        ps.fun = Math.min(100, ps.fun + 20);
        fedAny += 1;
      }
      if (runtimePets[pid]) runtimePets[pid].boopTimer = 2.4;
    });
    state.stats.petsFedTotal = (state.stats.petsFedTotal || 0) + fedAny;
    saveState();
    renderResourceBar();
    checkAchievements();
    if (App().playSfx) App().playSfx("good");
    if (App().showBulletin) App().showBulletin(`${meal.ico} Shared Bowl filled! All roaming cats enjoyed ${meal.label}.`, "info");
    openPlotDrawer(idx);
  }

  function placeToy(idx, key) {
    const toy = TOY_SHOP.find((t) => t.key === key);
    if (!toy) return;
    const owned = state.ownedToys.includes(key);
    if (!owned) {
      if (state.hearts < toy.cost) return;
      state.hearts -= toy.cost;
      state.ownedToys.push(key);
    }
    state.plots[idx] = { type: "toy", key, placedAtMs: virtualNowMs(state.dayOffset) };
    saveState();
    renderResourceBar();
    if (App().playSfx) App().playSfx("coin");
    openPlotDrawer(idx);
  }

  function openPetInspectDrawer(petId) {
    const panel = $("gardenPanel");
    if (!panel) return;
    activePlotIdx = -1;
    panel.classList.remove("hidden");

    const meta = PET_CATALOG.find((p) => p.id === petId);
    const ps = state.petStates[petId];
    if (!meta || !ps) return;
    ps.mealsToday = ps.mealsToday || emptyMeals();

    const meal = getCurrentMealWindow();
    const fedThisWindow = Boolean(ps.mealsToday[meal.key]);
    const isCranky = Boolean(ps.cranky);
    const canFeedOrEnergize = isCranky || !fedThisWindow;

    const pips = MEAL_WINDOWS.map((m) => {
      const filled = ps.mealsToday[m.key];
      return `<span class="feed-pip ${filled ? "filled" : ""}" title="${m.label}">${m.ico}</span>`;
    }).join("");

    const diaryIdx = (ps.fedToday + new Date().getMinutes()) % meta.diary.length;
    const diaryLine = meta.diary[diaryIdx];

    let feedBtnLabel = `${meal.ico} ${meal.label}`;
    if (isCranky) feedBtnLabel = "🥣 Energize";
    else if (fedThisWindow) feedBtnLabel = `${meal.ico} Fed! Next: ${meal.nextLabel}`;

    panel.innerHTML = `
      <div class="gp-bubble-bar">
        <button class="gp-bubble-btn primary" id="feedInspectBtn" ${canFeedOrEnergize ? "" : "disabled"}>
          ${feedBtnLabel}
        </button>
        <button class="gp-bubble-btn ico" id="petCuddleBtn" aria-label="Chin scratch">💕</button>
        <button class="gp-bubble-btn ico" id="petHomeBtn" aria-label="Send home to rest">🏠</button>
        <span class="gp-bubble-spacer"></span>
        <button class="gp-close" id="gpCloseBtn" aria-label="Close">✕</button>
      </div>
      <div class="cat-inspect-row">
        <canvas class="cat-preview-canvas" id="inspectPetCanvas"></canvas>
        <div style="flex:1;min-width:0;">
          <div style="font-weight:800;font-size:0.9rem;">
            ${meta.name} <span class="cat-trait-pill">${meta.trait}</span>
          </div>
          <div style="font-size:0.74rem;color:var(--muted);font-weight:700;">
            ${isCranky ? "😿 Unhappy (1d unfed) — quiz to energize!" : meta.breed}
          </div>
          <div style="font-size:0.76rem;font-weight:800;margin-top:1px;">
            Meals: <span class="feed-pips">${pips}</span>
            ${ps.fedToday >= 3 ? `<span style="color:var(--accent);margin-left:3px;">✨</span>` : ""}
          </div>
        </div>
      </div>
      <div class="cat-needs-grid">
        <div class="need-box">
          <div class="need-top"><span>Tummy</span><span>${ps.hunger}%</span></div>
          <div class="need-track"><div class="need-fill hunger" style="width:${ps.hunger}%"></div></div>
        </div>
        <div class="need-box">
          <div class="need-top"><span>Energy</span><span>${ps.energy}%</span></div>
          <div class="need-track"><div class="need-fill energy" style="width:${ps.energy}%"></div></div>
        </div>
        <div class="need-box">
          <div class="need-top"><span>Joy</span><span>${ps.fun}%</span></div>
          <div class="need-track"><div class="need-fill fun" style="width:${ps.fun}%"></div></div>
        </div>
      </div>
      <div class="cat-diary-box">
        <div class="cat-diary-title">📖 Diary</div>
        ${esc(diaryLine)}
      </div>
    `;

    if (Art() && Art().drawPetPortrait) Art().drawPetPortrait($("inspectPetCanvas"), petId);
    $("gpCloseBtn").onclick = closeGardenDrawer;

    if (canFeedOrEnergize) {
      $("feedInspectBtn").onclick = () => {
        const title = isCranky ? `🥣 Energize ${meta.name}` : `${meal.ico} Feed ${meta.name} (${meal.label})`;
        startCareQuiz(title, () => {
          feedPet(petId, meal);
          openPetInspectDrawer(petId);
        });
      };
    }

    $("petCuddleBtn").onclick = () => {
      ps.fun = Math.min(100, ps.fun + 15);
      if (runtimePets[petId]) runtimePets[petId].boopTimer = 2.5;
      saveState();
      if (App().playSfx) App().playSfx("purr");
      openPetInspectDrawer(petId);
    };

    $("petHomeBtn").onclick = () => {
      state.activePets = state.activePets.filter((x) => x !== petId);
      saveState();
      syncRuntimePets();
      renderResourceBar();
      closeGardenDrawer();
      if (App().playSfx) App().playSfx("tap");
      if (App().showBulletin) App().showBulletin(`🏠 ${meta.name} curled up indoors for a cosy nap.`, "info");
    };
  }

  function feedPet(petId, mealObj) {
    const ps = state.petStates[petId];
    if (!ps) return;
    const meal = mealObj || getCurrentMealWindow();
    ps.mealsToday = ps.mealsToday || emptyMeals();
    if (!ps.mealsToday[meal.key]) {
      ps.mealsToday[meal.key] = true;
    }
    ps.fedToday = countMeals(ps.mealsToday);
    ps.unfedDays = 0;
    ps.cranky = false;
    ps.hunger = Math.min(100, ps.hunger + 35);
    ps.energy = Math.min(100, ps.energy + 25);
    ps.fun = Math.min(100, ps.fun + 20);
    state.stats.petsFedTotal = (state.stats.petsFedTotal || 0) + 1;

    if (ps.fedToday === 3) {
      if (App().showBulletin) {
        const meta = PET_CATALOG.find((x) => x.id === petId);
        App().showBulletin(`✨ ${meta ? meta.name : "Kitty"} enjoyed all 3 daily meals & gained a Sparkle Aura!`, "info");
      }
      if (App().confetti) App().confetti();
    }
    if (runtimePets[petId]) runtimePets[petId].boopTimer = 2.0;

    saveState();
    renderResourceBar();
    checkAchievements();
    if (App().playSfx) App().playSfx("good");
  }

  function lurePet(petId) {
    const ps = state.petStates[petId];
    const meal = getCurrentMealWindow();
    ps.sulking = false;
    ps.cranky = false;
    ps.unfedDays = 0;
    ps.mealsToday = emptyMeals();
    ps.mealsToday[meal.key] = true;
    ps.fedToday = 1;
    ps.hunger = 85;
    ps.energy = 85;
    ps.fun = 85;
    const cap = getMaxActiveCats();
    if (state.activePets.length < cap && !state.activePets.includes(petId)) {
      state.activePets.push(petId);
    }
    saveState();
    syncRuntimePets();
    renderResourceBar();
    if (App().playSfx) App().playSfx("levelup");
    if (App().confetti) App().confetti();
  }

  function sweepMessAt(idx) {
    if (idx < 0 || idx >= state.messes.length) return;
    state.messes.splice(idx, 1);
    state.stats.messesCleaned = (state.stats.messesCleaned || 0) + 1;
    saveState();
    renderResourceBar();
    checkAchievements();
    if (App().playSfx) App().playSfx("tap");
  }

  // ---------------- CAT HOUSE + 5/5 RANDOM MINI-GAME UNLOCK CHALLENGE ----------------
  function startCatUnlockChallenge(petId) {
    if (App().pausePodcast) App().pausePodcast();
    const all = App().getWords ? App().getWords() : [];
    const meta = PET_CATALOG.find((x) => x.id === petId);
    const catName = meta ? meta.name : "Cat";
    if (all.length < 4) {
      lurePet(petId);
      if (App().showBulletin) App().showBulletin(`🐱 ${catName} trotted back home!`, "info");
      return;
    }

    const pool = shuffle(all);
    const items = [];
    const modes = [];
    const subModes = ["cloze", "para", "listen", "spell"];

    for (let k = 0; k < 5; k++) {
      let chosenMode = subModes[Math.floor(Math.random() * subModes.length)];
      let cand = pool.find((w) => {
        if (items.some((x) => x.id === w.id)) return false;
        if (chosenMode === "cloze") return w.ex && blankWordInSentence(w.ex, w.word).found;
        if (chosenMode === "para") return Boolean(w.para);
        if (chosenMode === "listen" || chosenMode === "spell") return w.word && !w.word.includes(" ");
        return true;
      });
      if (!cand) {
        chosenMode = "para";
        cand = pool.find((w) => w.para && !items.some((x) => x.id === w.id)) || pool[k % pool.length];
        if (!cand.para) chosenMode = "spell";
      }
      items.push(cand);
      modes.push(chosenMode);
    }

    $("gameModal").classList.remove("hidden");
    $("gameModalTitle").textContent = `🔓 5/5 Rescue: ${catName}`;
    activeGame = {
      mode: modes[0],
      mixedModes: modes,
      rescuePetId: petId,
      launchType: "cat_rescue",
      isCatchup: true,
      items,
      allWords: all,
      idx: 0,
      score: 0,
      combo: 0,
      answered: false,
      lastSpellGuess: "",
    };
    syncMusicBoxState(false);
    renderGameQuestion();
  }

  function openPetHouseModal() {
    const modal = $("catRosterModal");
    const body = $("catRosterBody");
    if (!modal || !body) return;
    modal.classList.remove("hidden");
    if ($("catRosterTitle")) $("catRosterTitle").textContent = "🐾 Tea-Garden Cat House";

    const cap = getMaxActiveCats();
    const meal = getCurrentMealWindow();

    const cards = PET_CATALOG.map((pet) => {
      const ps = state.petStates[pet.id];
      ps.mealsToday = ps.mealsToday || emptyMeals();
      const unlocked = state.unlockedPets.includes(pet.id);
      const isActive = state.activePets.includes(pet.id);
      const sulking = ps.sulking;
      const canFeedNow = ps.cranky || !ps.mealsToday[meal.key];

      let stateTxt = "Locked";
      let btnHtml = `<button class="cat-btn" data-unlock-pet="${pet.id}" ${state.hearts < pet.cost ? "disabled" : ""}>❤️ Adopt (${pet.cost})</button>`;

      if (sulking) {
        stateTxt = "😿 Went Home (2d unfed)";
        btnHtml = `<button class="cat-btn lure" data-lure-pet="${pet.id}">🔓 5/5 Challenge</button>`;
      } else if (unlocked) {
        stateTxt = ps.cranky
          ? "😿 Unhappy (1d unfed)"
          : isActive
            ? (ps.fedToday >= 3 ? "✨ Sparkling Outside" : "🌿 Roaming Lawn")
            : "🛋️ Napping Indoors";
        btnHtml = `
          <div style="display:flex;gap:4px;width:100%;">
            <button class="cat-btn ${isActive ? "secondary" : ""}" data-toggle-pet="${pet.id}">
              ${isActive ? "Rest" : "Let Out"}
            </button>
            ${isActive ? `<button class="cat-btn" data-feed-card="${pet.id}" ${canFeedNow ? "" : "disabled"}>${ps.cranky ? "🥣" : meal.ico}</button>` : ""}
          </div>`;
      }

      return `
        <div class="cat-card ${isActive ? "active-field" : ""} ${!unlocked ? "locked" : ""} ${sulking ? "sulking" : ""}">
          <canvas class="cat-preview-canvas" data-portrait="${pet.id}"></canvas>
          <strong>${pet.name}</strong>
          <span class="cat-breed">${pet.breed}</span>
          <span class="cat-state">${stateTxt}</span>
          ${btnHtml}
        </div>
      `;
    }).join("");

    body.innerHTML = `
      <p style="font-size:0.78rem;color:var(--muted);margin-bottom:4px;">
        Collect all 10 British Tea-Garden cats (up to ${cap} roaming). Current window: ${meal.ico} ${meal.label}.
      </p>
      <div class="cat-roster-grid">${cards}</div>
    `;

    if (Art() && Art().drawPetPortrait) {
      body.querySelectorAll("[data-portrait]").forEach((c) => Art().drawPetPortrait(c, c.dataset.portrait));
    }
    body.querySelectorAll("[data-unlock-pet]").forEach((b) => {
      b.onclick = () => {
        const pid = b.dataset.unlockPet;
        const meta = PET_CATALOG.find((x) => x.id === pid);
        if (!meta || state.hearts < meta.cost || state.unlockedPets.includes(pid)) return;
        state.hearts -= meta.cost;
        state.unlockedPets.push(pid);
        state.petStates[pid].unlocked = true;
        if (state.activePets.length < cap) state.activePets.push(pid);
        saveState();
        syncRuntimePets();
        renderResourceBar();
        checkAchievements();
        if (App().confetti) App().confetti();
        if (App().playSfx) App().playSfx("levelup");
        openPetHouseModal();
      };
    });
    body.querySelectorAll("[data-toggle-pet]").forEach((b) => {
      b.onclick = () => {
        const pid = b.dataset.togglePet;
        if (state.activePets.includes(pid)) {
          state.activePets = state.activePets.filter((x) => x !== pid);
        } else {
          if (state.activePets.length >= cap) {
            if (App().showBulletin) App().showBulletin(`🐾 Max ${cap} cats can roam at once—rest one or raise limit in Settings!`, "alert");
            return;
          }
          state.activePets.push(pid);
        }
        saveState();
        syncRuntimePets();
        renderResourceBar();
        checkAchievements();
        openPetHouseModal();
      };
    });
    body.querySelectorAll("[data-lure-pet]").forEach((b) => {
      b.onclick = () => {
        const pid = b.dataset.lurePet;
        modal.classList.add("hidden");
        startCatUnlockChallenge(pid);
      };
    });
    body.querySelectorAll("[data-feed-card]").forEach((b) => {
      b.onclick = () => {
        const pid = b.dataset.feedCard;
        const meta = PET_CATALOG.find((x) => x.id === pid);
        const ps = state.petStates[pid];
        const title = ps && ps.cranky ? `🥣 Energize ${meta ? meta.name : "Cat"}` : `${meal.ico} Feed ${meta ? meta.name : "Cat"} (${meal.label})`;
        modal.classList.add("hidden");
        startCareQuiz(title, () => {
          feedPet(pid, meal);
          openPetInspectDrawer(pid);
        });
      };
    });
  }

  function renderCatchupCard() {
    const all = App().getWords ? App().getWords() : [];
    const fading = App().getFadingWords ? App().getFadingWords() : [];
    const tricky = App().getTrickyWords ? App().getTrickyWords() : [];
    const reviewed = all.filter((w) => {
      const st = App().getCardState ? App().getCardState(w.id) : {};
      return st.status && st.status !== "new";
    }).length;

    const healthPct = reviewed > 0
      ? Math.max(10, Math.round(((reviewed - fading.length) / reviewed) * 100))
      : 100;

    if ($("catchupBarFill")) {
      $("catchupBarFill").style.width = `${healthPct}%`;
    }
    if ($("catchupMsg")) {
      if (fading.length > 0) {
        $("catchupMsg").textContent = `${fading.length} word${fading.length === 1 ? " is" : "s are"} below 70% Ebbinghaus retention—rescue them now!`;
      } else if (tricky.length > 0) {
        $("catchupMsg").textContent = `Retention looks strong (${healthPct}%)! ${tricky.length} tricky word${tricky.length === 1 ? "" : "s"} ready to polish.`;
      } else {
        $("catchupMsg").textContent = reviewed > 0
          ? `Memory health is ${healthPct}%—zero words overdue! Try a fresh Band 7.5 mix.`
          : "Start reviewing or playing games to activate your personal Forgetting Curve!";
      }
    }
  }

  function bumpMission(id, amount) {
    ensureDailyMissions();
    const dm = state.dailyMissions;
    if (!dm.ids.includes(id)) return;
    const m = MISSION_POOL.find((x) => x.id === id);
    if (!m) return;
    const prev = dm.progress[id] || 0;
    const next = Math.min(m.target, prev + (amount || 1));
    if (next !== prev) {
      dm.progress[id] = next;
      if (prev < m.target && next >= m.target && App().showBulletin) {
        App().showBulletin(`🎯 Mission ready to claim: ${m.title}! (${m.rewardText})`, "info");
      }
    }
  }

  function trackMissionEvent(eventType, payload) {
    ensureDailyMissions();
    const p = payload || {};
    if (eventType === "card_review" || eventType === "game_q" || eventType === "care_quiz") {
      bumpMission("word_rescue", 1);
    } else if (eventType === "game_finish") {
      if (p.mode === "spell" || p.mode === "sentence") bumpMission("hard_mode", 1);
      if (p.passedBar) bumpMission("game_champ", 1);
    }
    saveState();
    renderResourceBar();
    renderMissionsCard();
  }

  function renderMissionsCard() {
    const body = $("missionsBody");
    const pill = $("missionsProgressPill");
    const sweepBtn = $("claimSweepBtn");
    if (!body) return;

    ensureDailyMissions();
    const dm = state.dailyMissions;
    let doneCount = 0;

    body.innerHTML = dm.ids.map((id) => {
      const m = MISSION_POOL.find((x) => x.id === id);
      if (!m) return "";
      const cur = Math.min(m.target, dm.progress[id] || 0);
      const isComplete = cur >= m.target;
      const isClaimed = Boolean(dm.claimed[id]);
      if (isClaimed) doneCount += 1;

      const pct = Math.round((cur / m.target) * 100);
      let btnHtml = `<button class="mission-btn" data-mgo="${m.id}">Go →</button>`;
      if (isClaimed) btnHtml = `<button class="mission-btn claimed" disabled>✅ Claimed</button>`;
      else if (isComplete) btnHtml = `<button class="mission-btn claim" data-mclaim="${m.id}">Claim 🎁</button>`;

      return `
        <div class="mission-item ${isComplete ? "done" : ""} ${isClaimed ? "claimed" : ""}">
          <span class="mission-ico">${m.ico}</span>
          <div class="mission-body">
            <div class="mission-top">
              <strong>${m.title}</strong>
              <span class="mission-prog-txt">${cur}/${m.target} · ${m.rewardText}</span>
            </div>
            <div class="mission-desc">${m.desc}</div>
            <div class="mission-track"><div class="mission-fill" style="width:${pct}%"></div></div>
          </div>
          ${btnHtml}
        </div>
      `;
    }).join("");

    if (pill) pill.textContent = `${doneCount}/3`;

    if (sweepBtn) {
      const canSweep = doneCount === 3 && !dm.sweepClaimed;
      sweepBtn.classList.toggle("hidden", !canSweep);
    }

    body.querySelectorAll("[data-mclaim]").forEach((b) => {
      b.onclick = () => claimMissionReward(b.dataset.mclaim);
    });
    body.querySelectorAll("[data-mgo]").forEach((b) => {
      b.onclick = () => triggerMissionAction(b.dataset.mgo);
    });
  }

  function claimMissionReward(id) {
    ensureDailyMissions();
    const dm = state.dailyMissions;
    const m = MISSION_POOL.find((x) => x.id === id);
    if (!m || (dm.progress[id] || 0) < m.target || dm.claimed[id]) return;

    dm.claimed[id] = true;
    m.grant(state);
    saveState();
    renderResourceBar();
    renderMissionsCard();
    if (App().playSfx) App().playSfx("coin");
    if (App().confetti) App().confetti();
  }

  function triggerMissionAction(id) {
    const m = MISSION_POOL.find((x) => x.id === id);
    if (!m) return;
    if (m.id === "game_champ") startMiniGame("cloze");
    else if (m.id === "word_rescue") startCatchupGame();
    else if (m.id === "hard_mode") startMiniGame("sentence");
  }

  function renderAchievementsList() {
    const body = $("achieveBody");
    if (!body) return;
    const unlockedCount = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;
    if ($("achieveProgressPill")) {
      $("achieveProgressPill").textContent = `${unlockedCount}/${ACHIEVEMENTS.length}`;
    }

    const listHtml = ACHIEVEMENTS.map((a) => {
      const done = Boolean(state.achievements[a.id]);
      return `
        <div class="achieve-item ${done ? "unlocked" : ""}">
          <span class="ach-ico">${a.ico}</span>
          <div class="ach-body">
            <strong>${a.title} ${done ? "✅" : ""}</strong>
            <span>${a.desc}</span>
            <span class="ach-reward">Reward: ${a.rewardText}</span>
          </div>
        </div>
      `;
    }).join("");

    body.innerHTML = `<div class="achieve-list">${listHtml}</div>`;
  }

  function refreshGamesHub() {
    syncGameSkillChipLabels();
    updateGameBadges();
    renderCatchupCard();
    renderMissionsCard();
    renderAchievementsList();
  }

  function checkAchievements(silent) {
    const unlockedNow = [];
    ACHIEVEMENTS.forEach((a) => {
      if (!state.achievements[a.id] && a.check(state)) {
        state.achievements[a.id] = true;
        a.grant(state);
        unlockedNow.push(a);
      }
    });
    if (unlockedNow.length) {
      saveState();
      renderResourceBar();
      renderAchievementsList();
      if (!silent) {
        if (App().playSfx) App().playSfx("levelup");
        if (App().confetti) App().confetti();
        if (App().showBulletin) {
          App().showBulletin(`🏆 Badge unlocked: ${unlockedNow[0].title}! (${unlockedNow[0].rewardText})`, "info");
        }
      }
    } else {
      renderAchievementsList();
    }
  }

  function hasPendingGifts() {
    return countReadyClaims() > 0;
  }

  function renderResourceBar() {
    const cap = getMaxActiveCats();
    if ($("heartCountPill")) $("heartCountPill").textContent = `❤️ ${state.hearts}`;
    if ($("seedCountPill")) $("seedCountPill").textContent = `🌱 ${state.seeds}`;
    if ($("activeCatsBadge")) $("activeCatsBadge").textContent = `${state.activePets.length}/${cap}`;

    const cleanBtn = $("cleanAllMessBtn");
    if (cleanBtn) {
      cleanBtn.classList.toggle("hidden", state.messes.length === 0);
      if ($("messCountBadge")) $("messCountBadge").textContent = String(state.messes.length);
    }

    const giftDot = $("gamesGiftDot");
    if (giftDot) giftDot.classList.toggle("hidden", !hasPendingGifts());
  }

  function updateWeatherLabel() {
    const pill = $("gardenWeatherPill");
    if (!pill) return;
    if (!Art()) {
      pill.textContent = "⚠️ garden_art.js missing — reload!";
      return;
    }
    const tod = getEffectiveTimeOfDay();
    const sInfo = typeof Art().getSeasonInfo === "function"
      ? Art().getSeasonInfo(virtualNowMs(state.dayOffset))
      : { seasonLabel: "🌿 Garden", holidayLabel: "" };
    const meal = getCurrentMealWindow();
    const base = TIME_LABELS[tod] || TIME_LABELS.day;
    const hol = sInfo.holidayLabel ? ` · ${sInfo.holidayLabel}` : "";
    const rainTag = state.rain ? " · 🌧️ Drizzle" : "";
    pill.textContent = `${sInfo.seasonLabel}${hol} · ${base} · ${meal.ico}${rainTag}`;
  }

  function toggleFullscreen(force) {
    fullscreen = typeof force === "boolean" ? force : !fullscreen;
    document.body.classList.toggle("garden-fs", fullscreen);
    const exitBtn = $("exitFullscreenBtn");
    if (exitBtn) exitBtn.classList.toggle("hidden", !fullscreen);
    setTimeout(() => {
      syncViewportSize();
      renderFrame();
    }, 30);
  }

  // ---------------- TAB 3: GAMES, CATCH-UP & UNIVERSAL [🔊]/[💬] REPLAY ----------------
  function updateGameBadges() {
    const dg = state.dailyGames || {};
    const setTag = (id, claimed) => {
      const el = $(id);
      if (!el) return;
      el.textContent = claimed ? "✅ Daily Done" : "🎁 +1 ❤️ (70%+)";
      el.classList.toggle("claimed", Boolean(claimed));
    };
    setTag("badgeCloze", dg.cloze);
    setTag("badgePara", dg.para);
    setTag("badgeListen", dg.listen);
    setTag("badgeSpell", dg.spell);
    setTag("badgeSentence", dg.sentence);
    setTag("badgeCatchup", dg.catchup);
  }

  function syncGameSkillChipLabels() {
    const row = $("gameLevelRow");
    const gp = state.gamePrefs;
    if ($("gameFilterCollapsed") && App().formatCollapsedFilterLabel) {
      $("gameFilterCollapsed").textContent = App().formatCollapsedFilterLabel(gp.skill, gp.pos, gp.unit);
    }
    if (!row) return;
    row.querySelectorAll("[data-glvl]").forEach((btn) => {
      const sk = btn.getAttribute("data-glvl");
      btn.classList.toggle("active", sk === gp.skill);
      if (!btn.classList.contains("has-sub")) return;

      if (sk === "ALL") {
        const suffix = gp.skill === "ALL" && gp.pos && gp.pos !== "ALL" ? ` · ${gp.pos}` : "";
        btn.innerHTML = `${esc("All" + suffix)} <i class="sub-arrow">▴</i>`;
        btn.classList.toggle("sub-open", Boolean(gameSubOpen && gp.skill === "ALL"));
      } else {
        const base = SKILL_SHORT_LABELS[sk] || sk;
        const suffix = sk === gp.skill && gp.unit !== "ALL" ? ` · ${gp.unit}` : "";
        btn.innerHTML = `${esc(base + suffix)} <i class="sub-arrow">▴</i>`;
        btn.classList.toggle("sub-open", Boolean(gameSubOpen && gp.skill === sk));
      }
    });
  }

  function renderGameSubMenu() {
    const strip = $("gameSubMenu");
    syncGameSkillChipLabels();
    if (!strip) return;

    const gp = state.gamePrefs;
    if (!gameSubOpen || ["STAR", "DUE", "LEECH"].includes(gp.skill)) {
      strip.classList.add("hidden");
      strip.innerHTML = "";
      return;
    }

    const all = App().getWords ? App().getWords() : [];

    if (gp.skill === "ALL") {
      strip.classList.remove("hidden");
      strip.innerHTML = POS_FILTERS.map((pf) => {
        const cnt = pf.key === "ALL"
          ? all.length
          : pf.key === "TRAP"
            ? all.filter((w) => isTrapWord(w.word)).length
            : all.filter((w) => (w.pos || "").toLowerCase().startsWith(pf.key.replace(".", ""))).length;
        return `<button class="unit-chip ${pf.key === "ALL" ? "all-units" : ""} ${gp.pos === pf.key ? "active" : ""}" data-gpos="${esc(pf.key)}">${esc(pf.label)} (${cnt})</button>`;
      }).join("");

      strip.querySelectorAll("[data-gpos]").forEach((b) => {
        b.onclick = () => {
          gp.pos = b.dataset.gpos;
          gameSubOpen = false;
          saveState();
          renderGameSubMenu();
        };
      });
      return;
    }

    const units = App().getUnits ? App().getUnits(gp.skill) : [];
    if (!units.length) {
      strip.classList.add("hidden");
      strip.innerHTML = "";
      return;
    }

    const totalInSkill = all.filter((w) => w.level === gp.skill).length;
    strip.classList.remove("hidden");
    strip.innerHTML = [`<button class="unit-chip all-units ${gp.unit === "ALL" ? "active" : ""}" data-gu="ALL">✨ All ${esc(gp.skill)} (${totalInSkill})</button>`]
      .concat(
        units.map((u) => {
          const cnt = all.filter((w) => w.level === gp.skill && w.unit === u).length;
          return `<button class="unit-chip ${gp.unit === u ? "active" : ""}" data-gu="${esc(u)}">${esc(u)} (${cnt})</button>`;
        })
      )
      .join("");

    strip.querySelectorAll("[data-gu]").forEach((b) => {
      b.onclick = () => {
        gp.unit = b.dataset.gu;
        gp.unitBySkill = gp.unitBySkill || {};
        gp.unitBySkill[gp.skill] = gp.unit;
        gameSubOpen = false;
        saveState();
        renderGameSubMenu();
      };
    });
  }

  function getGamePool() {
    const all = App().getWords ? App().getWords() : [];
    const starred = App().getStarredSet ? App().getStarredSet() : new Set();
    const gp = state.gamePrefs;

    let pool = all.filter((w) => {
      if (gp.skill === "STAR") return starred.has(w.id);
      if (gp.skill === "DUE") {
        const ret = App().getRetentionPct ? App().getRetentionPct(w.id) : null;
        const st = App().getCardState ? App().getCardState(w.id) : {};
        return (ret !== null && ret < 75) || (st.lapses || 0) >= 2 || st.status === "again";
      }
      if (gp.skill === "LEECH") {
        const st = App().getCardState ? App().getCardState(w.id) : {};
        return (st.lapses || 0) >= 2;
      }
      if (gp.skill === "ALL") {
        if (gp.pos === "TRAP") return isTrapWord(w.word);
        if (gp.pos && gp.pos !== "ALL") {
          return (w.pos || "").toLowerCase().startsWith(gp.pos.replace(".", ""));
        }
        return true;
      }
      if (w.level !== gp.skill) return false;
      if (gp.unit !== "ALL" && w.unit !== gp.unit) return false;
      return true;
    });
    if (pool.length < 4) pool = all;
    return pool;
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function blankWordInSentence(sentence, word) {
    const cleanW = (word || "").trim();
    if (!sentence || !cleanW) return { html: esc(sentence || ""), found: false };
    const escRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const safeSent = esc(sentence);

    if (/\bone's\b/i.test(cleanW) || /\bsomething\b/i.test(cleanW)) {
      const parts = cleanW.split(/\s+/).map((tok, idx) => {
        const low = tok.toLowerCase();
        if (low === "one's") return "(?:my|your|his|her|their|our|its|one's)";
        if (low === "something") return "[a-z0-9'’\\s-]{1,34}";
        if (idx === 0 && App().buildWordVariants) {
          const vs = App().buildWordVariants(tok);
          if (vs.length) return `(?:${vs.map(escRx).join("|")})`;
        }
        return escRx(tok);
      });
      const phRx = new RegExp(`\\b(${parts.join("\\s+")})\\b`, "i");
      if (phRx.test(safeSent)) {
        return {
          html: safeSent.replace(phRx, `<span class="cloze-blank">______</span>`),
          found: true,
        };
      }
    }

    const variants = App().buildWordVariants ? App().buildWordVariants(cleanW) : [cleanW];
    for (const v of variants) {
      if (!v) continue;
      const rx = new RegExp(`\\b(${escRx(v)})\\b`, "i");
      if (rx.test(safeSent)) {
        return {
          html: safeSent.replace(rx, `<span class="cloze-blank">______</span>`),
          found: true,
        };
      }
    }

    if (!cleanW.includes(" ") && cleanW.length >= 5) {
      const stem = /[ey]$/.test(cleanW) ? cleanW.slice(0, -1) : cleanW;
      const stemRx = new RegExp(`\\b(${escRx(stem)}[a-z']*)\\b`, "i");
      if (stemRx.test(safeSent)) {
        return {
          html: safeSent.replace(stemRx, `<span class="cloze-blank">______</span>`),
          found: true,
        };
      }
    }

    return { html: safeSent, found: false };
  }

  function buildSpellingDiffHtml(guessRaw, targetRaw) {
    const g = (guessRaw || "").trim().toLowerCase();
    const t = (targetRaw || "").trim().toLowerCase();
    const n = g.length;
    const m = t.length;

    const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = 0; i <= n; i++) dp[i][0] = i;
    for (let j = 0; j <= m; j++) dp[0][j] = j;

    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        if (g[i - 1] === t[j - 1]) dp[i][j] = dp[i - 1][j - 1];
        else dp[i][j] = 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
      }
    }

    const cells = [];
    let i = n;
    let j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && g[i - 1] === t[j - 1]) {
        cells.push(`<span class="spell-ch ok">${esc(t[j - 1])}</span>`);
        i -= 1;
        j -= 1;
      } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
        cells.push(`<span class="spell-ch bad" title="Typed ${esc(g[i - 1])}">${esc(g[i - 1])}</span>`);
        i -= 1;
        j -= 1;
      } else if (j > 0 && dp[i][j] === dp[i][j - 1] + 1) {
        cells.push(`<span class="spell-ch miss" title="Missing ${esc(t[j - 1])}">${esc(t[j - 1])}</span>`);
        j -= 1;
      } else {
        cells.push(`<span class="spell-ch bad" title="Extra ${esc(g[i - 1])}">${esc(g[i - 1])}</span>`);
        i -= 1;
      }
    }
    return `<div class="spell-diff-row">${cells.reverse().join("")}</div>`;
  }

  function startCatchupGame() {
    if (App().pausePodcast) App().pausePodcast();
    const all = App().getWords ? App().getWords() : [];
    const fading = App().getFadingWords ? App().getFadingWords() : [];
    const tricky = App().getTrickyWords ? App().getTrickyWords() : [];

    const seenIds = new Set();
    let pool = [];
    tricky.concat(fading).forEach((w) => {
      if (!seenIds.has(w.id) && w.ex && blankWordInSentence(w.ex, w.word).found) {
        seenIds.add(w.id);
        pool.push(w);
      }
    });
    if (pool.length < 4) {
      shuffle(all.filter((w) => w.ex && blankWordInSentence(w.ex, w.word).found && !seenIds.has(w.id)))
        .slice(0, 8 - pool.length)
        .forEach((w) => pool.push(w));
    }

    if (!pool.length) {
      if (App().showBulletin) App().showBulletin("📚 Load vocab.json first!", "alert");
      return;
    }

    $("gameModal").classList.remove("hidden");
    $("gameModalTitle").textContent = "⏰ Forgetting Curve Rescue";
    activeGame = {
      mode: "cloze",
      launchType: "catchup",
      isCatchup: true,
      items: pool.slice(0, 8),
      allWords: all,
      idx: 0,
      score: 0,
      combo: 0,
      answered: false,
      lastSpellGuess: "",
    };
    syncMusicBoxState(false);
    renderGameQuestion();
  }

  function startTrapRescueGame() {
    if (App().pausePodcast) App().pausePodcast();
    const all = App().getWords ? App().getWords() : [];
    const tricky = App().getTrickyWords ? App().getTrickyWords() : [];
    const singleTraps = all.filter((w) => w.word && !w.word.includes(" ") && isTrapWord(w.word));
    const pool = shuffle(tricky.filter((w) => w.word && !w.word.includes(" "))).concat(shuffle(singleTraps));
    const unique = [];
    const seen = new Set();
    pool.forEach((w) => {
      if (!seen.has(w.id)) {
        seen.add(w.id);
        unique.push(w);
      }
    });
    if (!unique.length) return startMiniGame("spell");

    $("gameModal").classList.remove("hidden");
    $("gameModalTitle").textContent = "🩹 Spelling Trap Rescue";
    activeGame = {
      mode: "spell",
      launchType: "trap",
      isCatchup: true,
      items: unique.slice(0, 8),
      allWords: all,
      idx: 0,
      score: 0,
      combo: 0,
      answered: false,
      lastSpellGuess: "",
    };
    syncMusicBoxState(false);
    renderGameQuestion();
  }

  function startMiniGame(mode) {
    if (App().pausePodcast) App().pausePodcast();
    const all = App().getWords ? App().getWords() : [];
    const targetQ = 8;
    let pool = getGamePool();

    if (mode === "cloze") {
      pool = pool.filter((w) => w.ex && blankWordInSentence(w.ex, w.word).found);
      if (pool.length < 4) pool = all.filter((w) => w.ex && blankWordInSentence(w.ex, w.word).found);
    } else if (mode === "para") {
      pool = pool.filter((w) => w.para);
      if (pool.length < 4) pool = all.filter((w) => w.para);
    } else if (mode === "listen" || mode === "spell") {
      const singleWords = pool.filter((w) => w.word && !w.word.includes(" "));
      if (singleWords.length >= 4) pool = singleWords;
    } else if (mode === "sentence") {
      pool = pool.filter((w) => w.ex && w.ex.split(/\s+/).length >= 6);
      if (pool.length < 4) pool = all.filter((w) => w.ex);
    }

    const total = Math.min(targetQ, pool.length);
    if (!total) {
      if (App().showBulletin) App().showBulletin("📚 Load vocab.json first to unlock games!", "alert");
      return;
    }

    gameSubOpen = false;
    renderGameSubMenu();
    $("gameModal").classList.remove("hidden");

    const titles = {
      cloze: "🧩 Gap-Fill Cloze",
      para: "⇄ Paraphrase & POS Blitz",
      listen: "🎧 Listening Trap Blitz",
      spell: "⌨️ Spelling Challenge",
      sentence: "🫧 Sentence Builder",
    };
    $("gameModalTitle").textContent = titles[mode] || "🎮";

    let picked;
    if (mode === "spell" || mode === "listen") {
      const traps = shuffle(pool.filter((w) => isTrapWord(w.word)));
      const others = shuffle(pool.filter((w) => !isTrapWord(w.word)));
      picked = traps.concat(others).slice(0, total);
    } else {
      picked = shuffle(pool).slice(0, total);
    }

    activeGame = {
      mode,
      launchType: mode,
      isCatchup: false,
      items: picked,
      allWords: all,
      idx: 0,
      score: 0,
      combo: 0,
      answered: false,
      lastSpellGuess: "",
    };

    syncMusicBoxState(false);
    renderGameQuestion();
  }

  function renderGameQuestion() {
    if (!activeGame) return;
    const g = activeGame;
    const body = $("gameModalBody");
    const total = g.items.length;

    if (g.idx >= total) {
      finishMiniGame();
      return;
    }

    if (Array.isArray(g.mixedModes) && g.mixedModes[g.idx]) {
      g.mode = g.mixedModes[g.idx];
    }

    const item = g.items[g.idx];
    const nextItem = g.items[g.idx + 1];

    if (App().preloadAudio) {
      const urls = [item.wordAudio, item.exAudio];
      if (nextItem) urls.push(nextItem.wordAudio, nextItem.exAudio);
      App().preloadAudio(urls);
    }

    g.answered = false;
    g.lastSpellGuess = "";
    $("gameModalProg").textContent = `${g.idx + 1}/${total}`;
    $("gameModalBar").style.width = `${Math.round((g.idx / total) * 100)}%`;
    const comboEl = $("gameModalCombo");
    comboEl.classList.toggle("hidden", g.combo < 2);
    comboEl.textContent = `🔥 ×${g.combo}`;

    if (g.mode === "cloze") renderClozeQ(body, item, g);
    else if (g.mode === "para") renderParaQ(body, item, g);
    else if (g.mode === "listen") renderListenQ(body, item, g);
    else if (g.mode === "spell") renderSpellQ(body, item);
    else if (g.mode === "sentence") renderSentenceQ(body, item);
  }

  function pickDistractors(item, pool, count, preferFn, keyFn) {
    const getKey = keyFn || ((w) => String(w.word || "").trim().toLowerCase());
    const seen = new Set([getKey(item)]);
    const candidates = shuffle(pool.filter((w) => w.id !== item.id));
    const ordered = preferFn
      ? candidates.filter(preferFn).concat(candidates.filter((w) => !preferFn(w)))
      : candidates;
    const picked = [];
    for (const w of ordered) {
      const k = getKey(w);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      picked.push(w);
      if (picked.length >= count) break;
    }
    return picked;
  }

  function renderClozeQ(body, item, g) {
    const blanked = blankWordInSentence(item.ex, item.word);
    const dists = pickDistractors(item, g.allWords, 3, (w) => w.pos === item.pos);
    const options = shuffle([item, ...dists]);

    body.innerHTML = `
      <div class="quiz-prompt-box">
        <div class="cloze-sentence">${blanked.html}</div>
        <div class="quiz-meta-row">
          ${item.pos ? `<span class="pos-tag ${posClass(item.pos)}">${esc(item.pos)}</span>` : ""}
          <span class="quiz-sub-zh">${esc(item.def)}</span>
        </div>
      </div>
      <div class="quiz-options">
        ${options.map((o) => `<button class="quiz-opt-btn" data-opt-id="${o.id}">${esc(o.word)}</button>`).join("")}
      </div>
      <div class="quiz-feedback hidden" id="qFeedback"></div>
      <button class="next-q-btn hidden" id="qNextBtn">Next →</button>
    `;

    wireMcqHandlers(body, item, (chosenId) => chosenId === item.id, () => {
      if (App().playAudio) App().playAudio(item.exAudio, null, item.ex);
    });
  }

  function renderParaQ(body, item, g) {
    const dists = pickDistractors(
      item,
      g.allWords.filter((w) => w.para && w.para !== item.para),
      3,
      (w) => w.pos === item.pos,
      (w) => String(w.para || "").trim().toLowerCase()
    );
    const options = shuffle([item, ...dists]);

    body.innerHTML = `
      <div class="quiz-prompt-box">
        <div class="quiz-word-big">${esc(item.word)}</div>
        <div class="quiz-meta-row">
          ${item.pos ? `<span class="pos-tag ${posClass(item.pos)}">${esc(item.pos)}</span>` : ""}
          ${item.ipa ? `<span class="ipa-part">${esc(item.ipa)}</span>` : ""}
        </div>
        <div style="display:flex;justify-content:center;gap:6px;margin:7px 0;">
          <button class="audio-btn primary ico-only" id="paraPlayWord" aria-label="Play word">🔊</button>
          ${item.ex ? `<button class="audio-btn ico-only" id="paraPlayEx" aria-label="Play sentence">💬</button>` : ""}
        </div>
        <div class="quiz-sub-zh">Pick the closest IELTS Band 7.5 paraphrase (${esc(item.def)})</div>
      </div>
      <div class="quiz-options">
        ${options.map((o) => `<button class="quiz-opt-btn" data-opt-id="${o.id}">⇄ ${esc(o.para)}</button>`).join("")}
      </div>
      <div class="quiz-feedback hidden" id="qFeedback"></div>
      <button class="next-q-btn hidden" id="qNextBtn">Next →</button>
    `;

    if ($("paraPlayWord")) {
      $("paraPlayWord").onclick = () => App().playAudio && App().playAudio(item.wordAudio, $("paraPlayWord"), item.word);
    }
    if ($("paraPlayEx")) {
      $("paraPlayEx").onclick = () => App().playAudio && App().playAudio(item.exAudio, $("paraPlayEx"), item.ex);
    }

    wireMcqHandlers(body, item, (chosenId) => chosenId === item.id, () => {
      if (App().playAudio) App().playAudio(item.wordAudio, null, item.word);
    });
  }

  function renderListenQ(body, item, g) {
    const itemWord = String(item.word || "").toLowerCase();
    const dists = pickDistractors(
      item,
      g.allWords,
      3,
      (w) => {
        const ww = String(w.word || "").toLowerCase();
        return Boolean(ww) && (Math.abs(ww.length - itemWord.length) <= 2 || (itemWord[0] && ww[0] === itemWord[0]));
      }
    );
    const options = shuffle([item, ...dists]);

    body.innerHTML = `
      <div class="quiz-prompt-box">
        <button class="audio-btn primary" id="listenPlayBtn" style="padding:10px 20px;font-size:1.05rem;margin-bottom:8px;">
          🔊 Play British Audio
        </button>
        <div class="quiz-sub-zh">Hear the word carefully &amp; pick exact British spelling!</div>
      </div>
      <div class="quiz-options">
        ${options.map((o) => `<button class="quiz-opt-btn" data-opt-id="${o.id}">${esc(o.word)} <span class="ipa-part" style="font-size:0.74rem;margin-left:4px;">${esc(o.pos)}</span></button>`).join("")}
      </div>
      <div class="quiz-feedback hidden" id="qFeedback"></div>
      <button class="next-q-btn hidden" id="qNextBtn">Next →</button>
    `;

    const playBtn = $("listenPlayBtn");
    const triggerPlay = () => App().playAudio && App().playAudio(item.wordAudio, playBtn, item.word);
    playBtn.onclick = triggerPlay;
    setTimeout(triggerPlay, 100);

    wireMcqHandlers(body, item, (chosenId) => chosenId === item.id);
  }

  function renderSpellQ(body, item) {
    body.innerHTML = `
      <div class="quiz-prompt-box">
        <div style="font-size:0.74rem;font-weight:900;color:var(--sk-listen);margin-bottom:6px;">
          ⌨️ SPELLING CHALLENGE
        </div>
        <button class="audio-btn primary" id="listenPlayBtn" style="padding:10px 20px;font-size:1.05rem;margin-bottom:8px;">
          🔊 Play British Audio
        </button>
        <div class="quiz-sub-zh">${esc(item.pos || "")} · ${esc(item.def)}</div>
      </div>
      <div class="spell-input-row">
        <input type="text" id="spellInput" class="spell-input" placeholder="Type exact spelling…" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" />
        <button class="next-q-btn" id="spellCheckBtn" style="width:auto;margin-top:0;padding:0 16px;">Check</button>
      </div>
      <div class="quiz-feedback hidden" id="qFeedback"></div>
      <button class="next-q-btn hidden" id="qNextBtn">Next →</button>
    `;

    const playBtn = $("listenPlayBtn");
    const triggerPlay = () => App().playAudio && App().playAudio(item.wordAudio, playBtn, item.word);
    playBtn.onclick = triggerPlay;
    setTimeout(triggerPlay, 100);

    const inputEl = $("spellInput");
    const submitSpelling = () => {
      if (activeGame.answered) return;
      const guess = (inputEl.value || "").trim();
      if (!guess) return;
      activeGame.answered = true;
      activeGame.lastSpellGuess = guess;
      inputEl.disabled = true;
      $("spellCheckBtn").disabled = true;
      const ok = guess.toLowerCase() === item.word.trim().toLowerCase();
      inputEl.classList.add(ok ? "correct" : "wrong");
      handleQuestionScore(ok, item, body, () => {
        if (item.exAudio && App().playAudio) App().playAudio(item.exAudio, null, item.ex);
      });
    };
    $("spellCheckBtn").onclick = submitSpelling;
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") submitSpelling();
    });
  }

  function wireMcqHandlers(body, item, isCorrectFn, onAfterAnswer) {
    body.querySelectorAll("[data-opt-id]").forEach((btn) => {
      btn.onclick = () => {
        if (activeGame.answered) return;
        activeGame.answered = true;
        const ok = isCorrectFn(btn.dataset.optId);

        body.querySelectorAll("[data-opt-id]").forEach((b) => {
          b.disabled = true;
          if (b.dataset.optId === item.id) b.classList.add("correct");
          else if (b === btn && !ok) b.classList.add("wrong");
        });

        handleQuestionScore(ok, item, body, onAfterAnswer);
      };
    });
  }

  function makeSentenceChunks(sentence) {
    const words = (sentence || "").trim().split(/\s+/);
    if (words.length <= 7) return words;

    const chunks = [];
    for (let i = 0; i < words.length; ) {
      const take = words.length - i > 3 && words[i].length <= 4 ? 2 : 1;
      chunks.push(words.slice(i, i + take).join(" "));
      i += take;
    }

    while (chunks.length > 8) {
      let bestIdx = 0;
      let bestLen = Infinity;
      for (let i = 0; i < chunks.length - 1; i++) {
        const pairLen = chunks[i].length + chunks[i + 1].length;
        if (pairLen < bestLen) {
          bestLen = pairLen;
          bestIdx = i;
        }
      }
      chunks.splice(bestIdx, 2, `${chunks[bestIdx]} ${chunks[bestIdx + 1]}`);
    }
    return chunks;
  }

  function renderSentenceQ(body, item) {
    const chunks = makeSentenceChunks(item.ex);
    const pool = shuffle(chunks.map((text, idx) => ({ id: idx, text })));
    const placed = [];

    const paint = () => {
      const trayEl = $("spTray");
      const poolEl = $("spPool");
      if (!trayEl || !poolEl) return;

      trayEl.innerHTML = placed.length
        ? placed.map((c, pos) => `<button class="sp-bubble placed" data-remove="${pos}">${esc(c.text)}</button>`).join("")
        : `<span class="sp-placeholder">Tap word bubbles below in order…</span>`;

      poolEl.innerHTML = pool
        .filter((c) => !placed.some((p) => p.id === c.id))
        .map((c) => `<button class="sp-bubble" data-add="${c.id}">${esc(c.text)}</button>`)
        .join("");

      trayEl.querySelectorAll("[data-remove]").forEach((b) => {
        b.onclick = () => {
          if (activeGame.answered) return;
          placed.splice(Number(b.dataset.remove), 1);
          paint();
        };
      });
      poolEl.querySelectorAll("[data-add]").forEach((b) => {
        b.onclick = () => {
          if (activeGame.answered) return;
          const found = pool.find((x) => x.id === Number(b.dataset.add));
          if (found) placed.push(found);
          paint();
        };
      });
      if ($("spCheckBtn")) $("spCheckBtn").disabled = placed.length !== pool.length;
    };

    body.innerHTML = `
      <div class="quiz-prompt-box">
        <div style="font-weight:800;font-size:0.98rem;margin-bottom:6px;">${esc(item.word)} · ${esc(item.def)}</div>
        <div style="display:flex;justify-content:center;gap:6px;">
          <button class="audio-btn primary ico-only" id="spWordBtn" aria-label="Hear word">🔊</button>
          ${item.ex ? `<button class="audio-btn primary" id="spListenBtn">💬 Hear Sentence</button>` : ""}
        </div>
      </div>
      <div class="sp-tray" id="spTray"></div>
      <div class="sp-pool" id="spPool"></div>
      <div class="sp-actions">
        <button class="audio-btn" id="spResetBtn" style="flex:1;">↩️ Reset</button>
        <button class="next-q-btn" id="spCheckBtn" style="flex:2;margin-top:0;" disabled>Check Sentence</button>
      </div>
      <div class="quiz-feedback hidden" id="qFeedback"></div>
      <button class="next-q-btn hidden" id="qNextBtn">Next →</button>
    `;

    paint();
    if ($("spWordBtn")) {
      $("spWordBtn").onclick = () => App().playAudio && App().playAudio(item.wordAudio, $("spWordBtn"), item.word);
    }
    if ($("spListenBtn")) {
      $("spListenBtn").onclick = () => App().playAudio && App().playAudio(item.exAudio, $("spListenBtn"), item.ex);
    }
    $("spResetBtn").onclick = () => {
      if (activeGame.answered) return;
      placed.length = 0;
      paint();
    };
    $("spCheckBtn").onclick = () => {
      if (activeGame.answered) return;
      activeGame.answered = true;
      const built = placed.map((c) => c.text).join(" ").trim();
      const ok = built === chunks.join(" ").trim();

      const trayEl = $("spTray");
      trayEl.classList.add(ok ? "correct" : "wrong");
      trayEl.querySelectorAll(".sp-bubble").forEach((b, pos) => {
        b.classList.remove("placed");
        const isPosMatch = ok || (placed[pos] && placed[pos].text === chunks[pos]);
        b.classList.add(isPosMatch ? "correct" : "wrong");
        b.disabled = true;
      });

      $("spResetBtn").disabled = true;
      $("spCheckBtn").disabled = true;
      handleQuestionScore(ok, item, body, () => {
        if (App().playAudio) App().playAudio(item.exAudio, null, item.ex);
      });
    };
  }

  function handleQuestionScore(ok, item, body, onAfterAnswer) {
    const modeTag = activeGame.isCatchup ? "game:catchup" : `game:${activeGame.mode}`;

    if (ok) {
      activeGame.score += 1;
      activeGame.combo += 1;
      if (App().playSfx) App().playSfx("good");
      if (App().recordPractice) App().recordPractice(item.id, "good", modeTag);
    } else {
      activeGame.combo = 0;
      if (App().playSfx) App().playSfx("bad");
      if (App().recordPractice) App().recordPractice(item.id, "again", modeTag);
    }

    trackMissionEvent("game_q", {
      ok,
      mode: activeGame.mode,
      combo: activeGame.combo,
      isCatchup: activeGame.isCatchup,
    });

    const fb = $("qFeedback");
    fb.classList.remove("hidden", "correct", "wrong");
    fb.classList.add(ok ? "correct" : "wrong");

    const replayRowHtml = `
      <div style="display:flex;justify-content:center;gap:6px;margin-top:7px;">
        <button class="audio-btn primary ico-only" id="fbPlayWord" aria-label="Play word">🔊</button>
        ${item.ex ? `<button class="audio-btn ico-only" id="fbPlayEx" aria-label="Play sentence">💬</button>` : ""}
      </div>
    `;

    if (activeGame.mode === "sentence") {
      fb.innerHTML = ok
        ? `<strong>✅ Perfect sentence!</strong><div style="font-weight:700;margin-top:4px;color:var(--ink);">${esc(item.ex)}</div>${replayRowHtml}`
        : `<strong>❌ Out of order (red bubbles are misplaced)</strong>
           <div style="font-size:0.78rem;color:var(--muted);margin-top:4px;">Correct sentence:</div>
           <div style="font-weight:800;margin-top:2px;color:var(--ink);">${esc(item.ex)}</div>
           ${replayRowHtml}`;
    } else if (activeGame.mode === "spell") {
      const diffHtml = !ok ? buildSpellingDiffHtml(activeGame.lastSpellGuess, item.word) : "";
      fb.innerHTML = ok
        ? `<strong>✅ Exact spelling!</strong>
           <div><b>${esc(item.word)}</b> ${esc(item.ipa || "")} — ${esc(item.def)}</div>
           ${item.ex ? `<div style="font-size:0.8rem;color:var(--muted);margin-top:3px;">${esc(item.ex)}</div>` : ""}
           ${replayRowHtml}`
        : `<strong>❌ Not quite — check red/missing letters:</strong>
           ${diffHtml}
           <div>Correct: <b>${esc(item.word)}</b> ${esc(item.ipa || "")} — ${esc(item.def)}</div>
           ${item.ex ? `<div style="font-size:0.8rem;color:var(--muted);margin-top:3px;">${esc(item.ex)}</div>` : ""}
           ${replayRowHtml}`;
    } else {
      fb.innerHTML = `
        <strong>${ok ? "✅ Spot on!" : "❌ Not quite — Answer:"}</strong>
        <div><b>${esc(item.word)}</b> ${esc(item.ipa || "")} — ${esc(item.def)}</div>
        ${item.para ? `<div style="font-size:0.78rem;color:var(--accent-ink);margin-top:2px;">⇄ ${esc(item.para)}</div>` : ""}
        ${item.ex ? `<div style="font-size:0.8rem;color:var(--muted);margin-top:3px;">${esc(item.ex)}</div>` : ""}
        ${replayRowHtml}
      `;
    }

    if ($("fbPlayWord")) {
      $("fbPlayWord").onclick = () => App().playAudio && App().playAudio(item.wordAudio, $("fbPlayWord"), item.word);
    }
    if ($("fbPlayEx")) {
      $("fbPlayEx").onclick = () => App().playAudio && App().playAudio(item.exAudio, $("fbPlayEx"), item.ex);
    }

    if (onAfterAnswer) onAfterAnswer();

    const nextBtn = $("qNextBtn");
    nextBtn.classList.remove("hidden");
    nextBtn.textContent = activeGame.idx + 1 >= activeGame.items.length ? "Finish & Claim Rewards 🎉" : "Next →";
    nextBtn.onclick = () => {
      activeGame.idx += 1;
      renderGameQuestion();
    };
  }

  function finishMiniGame() {
    const g = activeGame;
    const total = g.items.length;
    const ratio = g.score / Math.max(1, total);
    const pct = Math.round(ratio * 100);
    $("gameModalBar").style.width = "100%";

    // Dedicated 5/5 Cat Return Challenge Finish Screen!
    if (g.launchType === "cat_rescue" && g.rescuePetId) {
      const petMeta = PET_CATALOG.find((x) => x.id === g.rescuePetId);
      const catName = petMeta ? petMeta.name : "Kitty";
      const wonAll = g.score === total;

      if (wonAll) {
        lurePet(g.rescuePetId);
        if (App().showBulletin) App().showBulletin(`🎉 5/5! ${catName} trotted right back to your Tea Garden!`, "info");
      } else if (App().playSfx) {
        App().playSfx("bad");
      }

      $("gameModalBody").innerHTML = `
        <div class="quiz-prompt-box" style="padding:20px 14px;">
          <div style="font-size:2.4rem;margin-bottom:6px;">${wonAll ? "🐱✨" : "😿"}</div>
          <h3 style="font-size:1.18rem;margin-bottom:4px;">${wonAll ? `Welcome back, ${catName}!` : `Score: ${g.score} / ${total}`}</h3>
          <p style="font-size:0.86rem;color:var(--muted);margin-bottom:10px;">
            ${wonAll
              ? `5/5 perfect! ${catName} is fed, happy, and roaming your lawn again.`
              : `You need all 5/5 correct to bring ${catName} back from the neighbour's!`}
          </p>
        </div>
        ${!wonAll ? `<button class="next-q-btn" id="retryGameBtn" style="margin-bottom:7px;">🔁 Try 5/5 Challenge Again</button>` : ""}
        <button class="${!wonAll ? "cat-btn secondary" : "next-q-btn"}" id="finishCloseGameBtn" style="${!wonAll ? "padding:10px;border-radius:13px;font-size:0.9rem;" : ""}">
          Back to Tea Garden 🐾
        </button>
      `;

      if ($("retryGameBtn")) {
        $("retryGameBtn").onclick = () => startCatUnlockChallenge(g.rescuePetId);
      }
      $("finishCloseGameBtn").onclick = () => {
        $("gameModal").classList.add("hidden");
        activeGame = null;
        syncMusicBoxState(true);
      };
      return;
    }

    const passedBar = ratio >= DAILY_BONUS_MIN_RATIO;
    const neededScore = Math.ceil(total * DAILY_BONUS_MIN_RATIO);
    const dailyKey = g.isCatchup ? "catchup" : g.mode;
    let heartBonus = 0;
    const missedDailyBonus = !state.dailyGames[dailyKey] && !passedBar;

    if (!state.dailyGames[dailyKey] && passedBar) {
      state.dailyGames[dailyKey] = true;
      heartBonus = 1;
    }

    state.hearts += heartBonus;
    state.stats.gamesPlayed = (state.stats.gamesPlayed || 0) + 1;
    if (g.mode === "spell" && ratio >= 0.75) state.stats.spellAces = (state.stats.spellAces || 0) + 1;

    saveState();
    trackMissionEvent("game_finish", { mode: g.mode, score: g.score, total, passedBar });
    renderResourceBar();
    refreshGamesHub();
    checkAchievements();

    if (passedBar && App().confetti) App().confetti();
    if (App().playSfx) App().playSfx(passedBar ? "levelup" : "good");

    $("gameModalBody").innerHTML = `
      <div class="quiz-prompt-box" style="padding:20px 14px;">
        <div style="font-size:2.4rem;margin-bottom:6px;">${passedBar ? "🏆" : "☕"}</div>
        <h3 style="font-size:1.18rem;margin-bottom:4px;">Score: ${g.score} / ${total} (${pct}%)</h3>
        <p style="font-size:0.86rem;color:var(--muted);margin-bottom:10px;">
          ${passedBar
            ? "Proper Band 7.5 precision — great job!"
            : "Warm-up complete! Keep studying to master these."}
        </p>
        ${missedDailyBonus ? `
          <div style="font-size:0.78rem;font-weight:800;color:var(--sk-write);background:var(--sk-write-bg);padding:6px 10px;border-radius:10px;margin-bottom:10px;">
            🎯 Reach 70%+ (${neededScore}/${total}) to claim today's +1 ❤️ daily bonus!
          </div>` : ""}
        <div style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap;">
          ${heartBonus ? `<span class="res-pill heart">+${heartBonus} ❤️ Daily</span>` : ""}
        </div>
      </div>
      ${missedDailyBonus ? `<button class="next-q-btn" id="retryGameBtn" style="margin-bottom:7px;">🔁 Try Again for 70%+ Bonus</button>` : ""}
      <button class="${missedDailyBonus ? "cat-btn secondary" : "next-q-btn"}" id="finishCloseGameBtn" style="${missedDailyBonus ? "padding:10px;border-radius:13px;font-size:0.9rem;" : ""}">
        Back to Games Hub 🎮
      </button>
    `;

    const retryBtn = $("retryGameBtn");
    if (retryBtn) {
      retryBtn.onclick = () => {
        if (g.launchType === "catchup") startCatchupGame();
        else if (g.launchType === "trap") startTrapRescueGame();
        else startMiniGame(g.mode);
      };
    }

    $("finishCloseGameBtn").onclick = () => {
      $("gameModal").classList.add("hidden");
      activeGame = null;
      refreshGamesHub();
      syncMusicBoxState(true);
    };
  }

  // ---------------- SECRET DOOR & UI WIRING ----------------
  function updateCheatClockBadge() {
    const badge = $("cheatDayStatus");
    if (!badge) return;
    badge.textContent = state.dayOffset === 0 ? "Day: Today" : `Day: +${state.dayOffset}d (${state.lastDayKey})`;
  }

  function bindUI() {
    bindCanvasControls();

    if ($("closeGameModalBtn")) {
      $("closeGameModalBtn").onclick = () => {
        $("gameModal").classList.add("hidden");
        activeGame = null;
        refreshGamesHub();
        syncMusicBoxState(true);
      };
    }

    if ($("openCatRosterBtn")) $("openCatRosterBtn").onclick = openPetHouseModal;
    if ($("closeCatRosterBtn")) $("closeCatRosterBtn").onclick = () => $("catRosterModal").classList.add("hidden");
    if ($("catRosterModal")) {
      $("catRosterModal").addEventListener("click", (e) => {
        if (e.target === $("catRosterModal")) $("catRosterModal").classList.add("hidden");
      });
    }

    if ($("gardenMusicBtn")) {
      $("gardenMusicBtn").onclick = () => {
        state.musicOn = !state.musicOn;
        saveState();
        syncMusicBoxState(true);
        if (App().playSfx) App().playSfx("tap");
      };
    }

    if ($("weatherToggleBtn")) {
      $("weatherToggleBtn").onclick = () => {
        if (!Art()) return;
        const cycle = ["auto", ...Art().SKY_ORDER];
        const i = cycle.indexOf(state.skyMode || "auto");
        state.skyMode = cycle[(i + 1) % cycle.length];
        saveState();
        updateWeatherLabel();
        if (App().playSfx) App().playSfx("tap");
      };
    }

    if ($("cleanAllMessBtn")) {
      $("cleanAllMessBtn").onclick = () => {
        if (!state.messes.length) return;
        state.stats.messesCleaned = (state.stats.messesCleaned || 0) + state.messes.length;
        state.messes = [];
        saveState();
        renderResourceBar();
        checkAchievements();
        if (App().playSfx) App().playSfx("good");
      };
    }
    if ($("cheatCleanMesses")) {
      $("cheatCleanMesses").onclick = () => {
        if (!state.messes.length) return;
        state.messes = [];
        saveState();
        renderResourceBar();
        if (App().showBulletin) App().showBulletin("🧹 Swept cleanly!", "info");
      };
    }

    if ($("postcardBtn")) {
      $("postcardBtn").onclick = () => {
        if (App().playSfx) App().playSfx("tap");
        openPostcardOverlay();
      };
    }

    if ($("gardenFullscreenBtn")) $("gardenFullscreenBtn").onclick = () => toggleFullscreen(true);
    if ($("exitFullscreenBtn")) $("exitFullscreenBtn").onclick = () => toggleFullscreen(false);

    const glRow = $("gameLevelRow");
    if (glRow) {
      glRow.querySelectorAll("[data-glvl]").forEach((btn) => {
        btn.onclick = () => {
          const val = btn.dataset.glvl;
          const isSub = btn.classList.contains("has-sub");
          const gp = state.gamePrefs;
          gp.unitBySkill = gp.unitBySkill || {};
          const alreadyActive = gp.skill === val;

          if (isSub) {
            if (alreadyActive) {
              gameSubOpen = !gameSubOpen;
            } else {
              gp.skill = val;
              gp.unit = val === "ALL" ? "ALL" : (gp.unitBySkill[val] || "ALL");
              gameSubOpen = true;
            }
          } else {
            gp.skill = val;
            gp.unit = "ALL";
            gameSubOpen = false;
          }
          saveState();
          renderGameSubMenu();
        };
      });
    }

    document.addEventListener("pointerdown", (e) => {
      if (gameSubOpen && !e.target.closest("#gameSubMenu, #gameLevelRow .chip.has-sub")) {
        gameSubOpen = false;
        renderGameSubMenu();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && gameSubOpen) {
        gameSubOpen = false;
        renderGameSubMenu();
      }
    });

    if ($("launchClozeBtn")) $("launchClozeBtn").onclick = () => startMiniGame("cloze");
    if ($("launchParaBtn")) $("launchParaBtn").onclick = () => startMiniGame("para");
    if ($("launchListenBtn")) $("launchListenBtn").onclick = () => startMiniGame("listen");
    if ($("launchSpellBtn")) $("launchSpellBtn").onclick = () => startMiniGame("spell");
    if ($("launchSentenceBtn")) $("launchSentenceBtn").onclick = () => startMiniGame("sentence");
    if ($("launchCatchupBtn")) $("launchCatchupBtn").onclick = startCatchupGame;
    if ($("launchTrapRescueBtn")) $("launchTrapRescueBtn").onclick = startTrapRescueGame;

    if ($("claimSweepBtn")) {
      $("claimSweepBtn").onclick = () => {
        ensureDailyMissions();
        const dm = state.dailyMissions;
        if (!dm.ids.every((id) => dm.claimed[id]) || dm.sweepClaimed) return;
        dm.sweepClaimed = true;
        state.hearts += 2;
        state.seeds += 1;
        state.stats.sweepsCompleted = (state.stats.sweepsCompleted || 0) + 1;
        saveState();
        renderResourceBar();
        refreshGamesHub();
        checkAchievements();
        if (App().playSfx) App().playSfx("levelup");
        if (App().confetti) App().confetti();
        if (App().showBulletin) App().showBulletin("🫖 Full Daily Sweep claimed! (+2 ❤️ +1 🌱)", "info");
      };
    }

    if ($("secretDoorToggle")) {
      $("secretDoorToggle").onclick = () => $("secretCheatDrawer").classList.toggle("hidden");
    }
    if ($("cheatAddHearts")) $("cheatAddHearts").onclick = () => { state.hearts += 30; saveState(); renderResourceBar(); };
    if ($("cheatAddGarden")) $("cheatAddGarden").onclick = () => { state.seeds += 10; saveState(); renderResourceBar(); };
    if ($("cheatUnlockAllCats")) {
      $("cheatUnlockAllCats").onclick = () => {
        PET_CATALOG.forEach((p) => {
          if (!state.unlockedPets.includes(p.id)) state.unlockedPets.push(p.id);
          state.petStates[p.id].unlocked = true;
          state.petStates[p.id].sulking = false;
        });
        saveState();
        checkAchievements();
        if (App().confetti) App().confetti();
        if (App().showBulletin) App().showBulletin("🐾 All 10 Tea-Garden cats unlocked in the Cat House!", "info");
      };
    }
    if ($("cheatUnlockAchieve")) {
      $("cheatUnlockAchieve").onclick = () => {
        ACHIEVEMENTS.forEach((a) => {
          if (!state.achievements[a.id]) {
            state.achievements[a.id] = true;
            a.grant(state);
          }
        });
        saveState();
        renderResourceBar();
        renderAchievementsList();
        if (App().confetti) App().confetti();
      };
    }
    if ($("cheatToggleRain")) {
      $("cheatToggleRain").onclick = () => {
        state.rain = !state.rain;
        saveState();
        updateWeatherLabel();
        if (state.rain && App().showBulletin) {
          App().showBulletin(RAIN_PHRASES[Math.floor(Math.random() * RAIN_PHRASES.length)], "info");
        }
      };
    }
    if ($("cheatNextDay")) {
      $("cheatNextDay").onclick = () => {
        state.dayOffset += 1;
        const nextKey = dayKeyFromMs(virtualNowMs(state.dayOffset));
        applyDayTransitions(1, nextKey);
        updateCheatClockBadge();
      };
    }
    if ($("cheatResetDay")) {
      $("cheatResetDay").onclick = () => {
        state.dayOffset = 0;
        state.lastDayKey = dayKeyFromMs(Date.now());
        ensureDailyMissions();
        saveState();
        updateCheatClockBadge();
        updateWeatherLabel();
        refreshGamesHub();
        if (App().refreshViews) App().refreshViews();
      };
    }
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

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);