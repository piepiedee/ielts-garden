/* ==========================================================================
   garden_art.js — Procedural 2x Pixel-Art Renderer (0 KB External Assets)
   6 Time Skies · 4 Seasons · Holiday Props · 10 Cat Breeds · Word Bubbles
   ========================================================================== */
(function (global) {
  "use strict";

  const WORLD_W = 640;
  const WORLD_H = 260;
  const PX = 2;

  const GRID = {
    cols: 9,
    rows: 4,
    x0: 188,
    y0: 118,
    cw: 28,
    ch: 30,
  };

  const ZONES = {
    pond: { x: 14, y: 124, w: 120, h: 92 },
    bridge: { x: 116, y: 142, w: 56, h: 38 },
    porch: { x: 468, y: 162, w: 158, h: 64 },
    shelterSpots: [
      { x: 486, y: 192 },
      { x: 514, y: 204 },
      { x: 544, y: 196 },
      { x: 576, y: 210 },
      { x: 604, y: 198 },
    ],
  };

  // Strict walkable coordinates so cats never walk into deep pond or cottage roof!
  const WALK_BOUNDS = {
    minX: 174,
    maxX: 610,
    minY: 114,
    maxY: 244,
    porchMinX: 472,
    porchMinY: 174,
  };

  const SKY_ORDER = ["dawn", "sunrise", "day", "sunset", "dusk", "night"];

  // ---------------- PIXEL PRIMITIVES ----------------
  function r(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(x) * PX,
      Math.round(y) * PX,
      Math.round(w) * PX,
      Math.round(h) * PX
    );
  }

  function d(ctx, x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x) * PX, Math.round(y) * PX, PX, PX);
  }

  // ---------------- 6 TIME-OF-DAY SKIES ----------------
  const SKY_THEMES = {
    dawn: {
      top: "#33436e",
      mid: "#7d6d8e",
      low: "#e09c8a",
      hillFar: "#4d6166",
      hillNear: "#365445",
      sun: "#ffd2a6",
      sunGlow: "rgba(255, 198, 150, 0.22)",
      tint: "rgba(120, 95, 155, 0.12)",
      isNight: false,
      starsVisible: true,
      warmWindows: true,
    },
    sunrise: {
      top: "#6b79a8",
      mid: "#d9928c",
      low: "#f7cf9c",
      hillFar: "#7f8f84",
      hillNear: "#5c805e",
      sun: "#ffe69a",
      sunGlow: "rgba(255, 214, 130, 0.28)",
      tint: "rgba(255, 198, 135, 0.08)",
      isNight: false,
      starsVisible: false,
      warmWindows: true,
    },
    day: {
      top: "#57a6e0",
      mid: "#87ccf5",
      low: "#c6ebfc",
      hillFar: "#72a87b",
      hillNear: "#519156",
      sun: "#fff099",
      sunGlow: "rgba(255, 240, 153, 0.24)",
      tint: null,
      isNight: false,
      starsVisible: false,
      warmWindows: false,
    },
    sunset: {
      top: "#454173",
      mid: "#b85c6f",
      low: "#f29d63",
      hillFar: "#58526e",
      hillNear: "#3c5449",
      sun: "#ffbe6b",
      sunGlow: "rgba(255, 152, 92, 0.3)",
      tint: "rgba(180, 70, 50, 0.11)",
      isNight: false,
      starsVisible: false,
      warmWindows: true,
    },
    dusk: {
      top: "#20284d",
      mid: "#4a3e6b",
      low: "#945a6e",
      hillFar: "#32354f",
      hillNear: "#263d35",
      sun: "#f0d9b5",
      sunGlow: "rgba(235, 190, 160, 0.18)",
      tint: "rgba(38, 28, 70, 0.22)",
      isNight: true,
      starsVisible: true,
      warmWindows: true,
    },
    night: {
      top: "#0e1529",
      mid: "#182442",
      low: "#243558",
      hillFar: "#1a2938",
      hillNear: "#1b332c",
      sun: "#f5f0c8",
      sunGlow: "rgba(235, 240, 255, 0.18)",
      tint: "rgba(10, 18, 40, 0.28)",
      isNight: true,
      starsVisible: true,
      warmWindows: true,
    },
  };

  // ---------------- SEASON & HOLIDAY DETECTION ----------------
  function getSeasonInfo(nowMs) {
    const dt = new Date(nowMs || Date.now());
    const m = dt.getMonth() + 1; // 1..12
    const day = dt.getDate();

    let season = "spring";
    let seasonLabel = "🌸 Spring";
    if (m >= 6 && m <= 8) {
      season = "summer";
      seasonLabel = "🌿 Summer";
    } else if (m >= 9 && m <= 11) {
      season = "autumn";
      seasonLabel = "🍂 Autumn";
    } else if (m === 12 || m <= 2) {
      season = "winter";
      seasonLabel = "❄️ Winter";
    }

    let holiday = null;
    let holidayLabel = "";
    if ((m === 12 && day >= 31) || (m === 1 && day <= 2)) {
      holiday = "newyear";
      holidayLabel = "🎆 New Year";
    } else if (m === 12 && day >= 20 && day <= 27) {
      holiday = "xmas";
      holidayLabel = "🎄 Festive Lights";
    } else if (m === 10 && day >= 27 && day <= 31) {
      holiday = "halloween";
      holidayLabel = "🎃 Spooky Tea";
    } else if (m === 2 && day >= 13 && day <= 15) {
      holiday = "valentine";
      holidayLabel = "💝 Love Letters";
    } else if (m === 4 && day >= 1 && day <= 18) {
      holiday = "easter";
      holidayLabel = "🥚 Spring Egg Hunt";
    }

    return { season, seasonLabel, holiday, holidayLabel };
  }

  const FLOWER_STYLES = {
    rose: { name: "English Rose", petal: "#e85d75", petal2: "#ff99ac", center: "#ffe066", stem: "#2f7d44" },
    chamomile: { name: "Chamomile", petal: "#fffdf5", petal2: "#eae4d2", center: "#f4b932", stem: "#3b8a4b" },
    lavender: { name: "Cotswold Lavender", petal: "#8d6be8", petal2: "#bca5fa", center: "#e3d6ff", stem: "#3f7d58" },
    bluebell: { name: "Bluebell", petal: "#4c8cf5", petal2: "#8cb8ff", center: "#e8f2ff", stem: "#2b7345" },
    tulip: { name: "Honey Tulip", petal: "#f59f27", petal2: "#ffd166", center: "#fff0a8", stem: "#358044" },
    camellia: { name: "Tea Camellia", petal: "#f27ca6", petal2: "#ffb8d2", center: "#ffd95a", stem: "#246638" },
  };

  const TOY_STYLES = {
    box: { name: "Fortnum Tea Crate" },
    tree: { name: "Garden Trellis Perch" },
    yarn: { name: "Wool Yarn Ball" },
    cushion: { name: "Tartan Cushion" },
    bowl: { name: "Biscuit & Milk Bowl" },
  };

  // 10 Distinct Collectible British Tea-Garden Cats
  const PET_PALETTES = {
    earl_grey: {
      coat: "#6e7b8b",
      shade: "#525e6d",
      belly: "#d7dde6",
      earIn: "#e39ca6",
      eye: "#d48a28",
      collar: "#c93b47",
      pattern: "solid",
      ears: "classic",
    },
    scone: {
      coat: "#e68a3e",
      shade: "#b85f1c",
      belly: "#fff1d9",
      earIn: "#f4a4a4",
      eye: "#2e7844",
      collar: "#2a7b5c",
      pattern: "tabby",
      ears: "classic",
    },
    crumpet: {
      coat: "#fff7ea",
      shade: "#d8cbb8",
      belly: "#ffffff",
      patchA: "#de7b35",
      patchB: "#3e3633",
      earIn: "#f0a3a8",
      eye: "#357855",
      collar: "#e06d83",
      pattern: "calico",
      ears: "classic",
    },
    darjeeling: {
      coat: "#2c2f38",
      shade: "#1b1d24",
      belly: "#f7f5f0",
      earIn: "#d9929b",
      eye: "#f0c84b",
      collar: "#d4a638",
      pattern: "tuxedo",
      ears: "classic",
    },
    chamomile: {
      coat: "#f5ebd8",
      shade: "#8a6d56",
      belly: "#fffaf0",
      earIn: "#e5a3a8",
      eye: "#4694e8",
      collar: "#6a4fc9",
      pattern: "points",
      ears: "classic",
      fluffy: true,
    },
    oolong: {
      coat: "#a8b2bd",
      shade: "#5a636e",
      belly: "#eef2f6",
      earIn: "#e2a2ab",
      eye: "#40916c",
      collar: "#1d6ec2",
      pattern: "tabby",
      ears: "classic",
    },
    matcha: {
      coat: "#e6cfa8",
      shade: "#bf9e6b",
      belly: "#fff8eb",
      earIn: "#f0a8ad",
      eye: "#422c1d",
      collar: "#2b8a57",
      pattern: "solid",
      ears: "folded",
    },
    biscuit: {
      coat: "#d47d43",
      shade: "#8e481d",
      belly: "#fae3c6",
      earIn: "#f2a7a7",
      eye: "#d99b26",
      collar: "#c44569",
      pattern: "ticked",
      ears: "tall",
    },
    clotted_cream: {
      coat: "#ffffff",
      shade: "#dce2eb",
      belly: "#ffffff",
      earIn: "#f5b0be",
      eye: "#4ea3f5",
      eyeR: "#eab038",
      collar: "#8e58c9",
      pattern: "solid",
      ears: "classic",
      fluffy: true,
    },
    pimms: {
      coat: "#d99b52",
      shade: "#59351c",
      belly: "#fcedd4",
      earIn: "#e89ca0",
      eye: "#379663",
      collar: "#b8354b",
      pattern: "bengal",
      ears: "classic",
    },
  };

  // ---------------- BACKGROUND, SEASONS & HOLIDAYS ----------------
  function drawSkyAndHills(ctx, state, t, seasonInfo) {
    const theme = SKY_THEMES[state.timeOfDay] || SKY_THEMES.day;
    const isWinter = seasonInfo.season === "winter";
    const isAutumn = seasonInfo.season === "autumn";

    r(ctx, 0, 0, WORLD_W, 34, theme.top);
    r(ctx, 0, 34, WORLD_W, 30, theme.mid);
    r(ctx, 0, 64, WORLD_W, 28, theme.low);

    if (theme.starsVisible) {
      const stars = [
        [28, 12], [66, 24], [108, 9], [154, 28], [198, 14], [244, 22],
        [292, 8], [338, 25], [386, 13], [430, 19], [472, 10], [520, 26],
        [570, 12], [612, 20], [82, 42], [216, 46], [358, 40], [492, 44],
      ];
      stars.forEach(([sx, sy], idx) => {
        const blink = Math.sin(t * 2.2 + idx * 1.3) > 0.25;
        d(ctx, sx, sy, blink ? "#fff9d6" : "#98accf");
        if (idx % 4 === 0 && blink) {
          d(ctx, sx - 1, sy, "rgba(255,249,214,0.45)");
          d(ctx, sx + 1, sy, "rgba(255,249,214,0.45)");
        }
      });
    }

    // New Year gentle sky fireworks
    if (seasonInfo.holiday === "newyear" && theme.isNight) {
      const bursts = [
        [140, 28, "#ff7eb6"], [290, 22, "#ffe066"], [420, 30, "#70e6ff"],
      ];
      bursts.forEach(([fx, fy, col], bi) => {
        const phase = (t * 0.9 + bi * 0.4) % 1;
        const rad = 2 + Math.floor(phase * 10);
        for (let a = 0; a < 8; a++) {
          const ang = (a * Math.PI) / 4;
          d(ctx, fx + Math.cos(ang) * rad, fy + Math.sin(ang) * rad, col);
        }
      });
    }

    // Sun or Crescent Moon
    const celPos = {
      dawn: [68, 52],
      sunrise: [108, 42],
      day: [518, 18],
      sunset: [406, 44],
      dusk: [452, 48],
      night: [518, 18],
    }[state.timeOfDay] || [518, 18];

    r(ctx, celPos[0] - 3, celPos[1] - 3, 20, 20, theme.sunGlow);
    if (theme.isNight) {
      r(ctx, celPos[0], celPos[1], 12, 12, theme.sun);
      r(ctx, celPos[0] + 4, celPos[1] - 1, 9, 10, theme.top);
    } else {
      r(ctx, celPos[0], celPos[1], 14, 14, theme.sun);
      r(ctx, celPos[0] + 2, celPos[1] - 1, 10, 16, theme.sun);
    }

    if (state.shootingStar && state.shootingStar.active) {
      const s = state.shootingStar;
      for (let i = 0; i < 6; i++) {
        r(ctx, s.x - i * 4, s.y - i * 2, 3, 2, i === 0 ? "#ffffff" : "rgba(255, 244, 180, 0.55)");
      }
      r(ctx, s.x + 1, s.y, 3, 3, "#fffce0");
    }

    if (!theme.isNight) {
      const cloudCol = state.rain ? "#b8c7d8" : state.timeOfDay === "sunset" ? "#f5c2b0" : "#ffffff";
      const cloudSh = state.rain ? "#97a8bd" : state.timeOfDay === "sunset" ? "#db9992" : "#e3eff7";
      [45, 195, 355, 515].forEach((base, i) => {
        const cx = ((base + t * (2.5 + i * 0.4)) % (WORLD_W + 70)) - 45;
        const cy = 14 + (i % 2) * 14;
        r(ctx, cx + 6, cy, 18, 8, cloudCol);
        r(ctx, cx, cy + 4, 30, 8, cloudCol);
        r(ctx, cx + 2, cy + 10, 26, 2, cloudSh);
      });
    }

    // Cotswold Hills tinted slightly by season
    const farCol = isWinter && !theme.isNight ? "#9ab0b8" : theme.hillFar;
    const nearCol = isWinter && !theme.isNight ? "#6d9184" : isAutumn && !theme.isNight ? "#6e874e" : theme.hillNear;
    [
      [0, 74, 110], [88, 66, 130], [190, 72, 140], [310, 64, 150], [435, 70, 120], [540, 66, 110],
    ].forEach(([hx, hy, hw]) => {
      r(ctx, hx, hy, hw, 92 - hy, farCol);
      r(ctx, hx + 12, hy - 5, hw - 24, 6, farCol);
    });
    r(ctx, 0, 78, WORLD_W, 14, nearCol);
    for (let x = 20; x < WORLD_W; x += 68) {
      r(ctx, x, 73, 36, 7, nearCol);
    }

    // Seasonal Garden Hedgerow
    const hedgeMain = theme.isNight
      ? "#1a3c29"
      : isWinter ? "#3d6b57" : isAutumn ? "#7d6833" : "#2f6b3c";
    const hedgeTop = theme.isNight
      ? "#244e36"
      : isWinter ? "#d9ebef" : isAutumn ? "#b87b33" : "#3d854b";

    r(ctx, 0, 84, WORLD_W, 10, hedgeMain);
    for (let x = 8; x < 475; x += 22) {
      r(ctx, x, 81, 14, 5, hedgeTop);
      if (x % 44 === 8 && !isWinter) {
        d(ctx, x + 4, 83, isAutumn ? "#e69a37" : "#f07a94");
        d(ctx, x + 9, 85, isAutumn ? "#c94c38" : "#ffd970");
      }
    }
    r(ctx, 168, 90, 306, 5, theme.isNight ? "#485263" : "#cfc7b4");
    for (let x = 172; x < 472; x += 18) {
      r(ctx, x, 86, 4, 8, theme.isNight ? "#5d687a" : "#ebe5d8");
      if (isWinter && !theme.isNight) r(ctx, x, 85, 4, 2, "#f4faff");
    }
  }

  function drawMeadowGround(ctx, state, seasonInfo) {
    const theme = SKY_THEMES[state.timeOfDay] || SKY_THEMES.day;
    const night = theme.isNight;
    const isWinter = seasonInfo.season === "winter";
    const isAutumn = seasonInfo.season === "autumn";

    let grassA = night ? "#224a34" : state.rain ? "#4e8f4d" : "#5ca856";
    let grassB = night ? "#1c402c" : state.rain ? "#468245" : "#539b4e";
    let grassTuft = night ? "#2d5c42" : "#6dbb64";

    if (!night && isAutumn) {
      grassA = state.rain ? "#628246" : "#6f944b";
      grassB = state.rain ? "#58753e" : "#648743";
      grassTuft = "#a88844";
    } else if (!night && isWinter) {
      grassA = "#69917e";
      grassB = "#5e8573";
      grassTuft = "#d9ebf0";
    }

    r(ctx, 0, 92, WORLD_W, WORLD_H - 92, grassA);
    for (let y = 96; y < WORLD_H; y += 16) {
      r(ctx, 0, y, WORLD_W, 8, grassB);
    }

    const tufts = [
      [152, 108], [176, 136], [160, 212], [184, 244], [244, 246],
      [318, 245], [392, 247], [452, 114], [456, 232], [62, 236],
    ];
    tufts.forEach(([tx, ty], i) => {
      d(ctx, tx, ty, grassTuft);
      d(ctx, tx + 2, ty - 1, grassTuft);
      if (i % 2 === 0 && !isWinter) d(ctx, tx + 1, ty - 2, isAutumn ? "#e69a37" : "#fff3b0");
    });

    // Flagstone Tea Path
    const stoneCol = night ? "#4f5666" : "#cfc5b2";
    const stoneEdge = night ? "#393f4d" : "#a89d89";
    [
      [148, 174, 16, 8], [166, 182, 18, 9], [182, 238, 20, 8],
      [212, 241, 22, 8], [248, 240, 20, 8], [284, 242, 24, 8],
      [324, 240, 22, 8], [362, 242, 20, 8], [398, 239, 22, 8],
      [434, 232, 20, 9], [456, 218, 18, 9],
    ].forEach(([sx, sy, sw, sh]) => {
      r(ctx, sx, sy + 1, sw, sh, stoneEdge);
      r(ctx, sx + 1, sy, sw - 2, sh - 1, stoneCol);
    });

    // Easter hidden painted eggs!
    if (seasonInfo.holiday === "easter") {
      [[175, 118, "#ff99b8"], [450, 226, "#88d4ff"], [150, 228, "#ffe066"]].forEach(([ex, ey, col]) => {
        r(ctx, ex, ey, 4, 5, col);
        r(ctx, ex, ey + 2, 4, 1, "#ffffff");
      });
    }
  }

  function drawPondAndBridge(ctx, state, t, seasonInfo) {
    const theme = SKY_THEMES[state.timeOfDay] || SKY_THEMES.day;
    const night = theme.isNight;
    const isWinter = seasonInfo.season === "winter";
    const isAutumn = seasonInfo.season === "autumn";

    const waterBase = night ? "#1f496e" : isWinter ? "#6aa8cc" : state.rain ? "#4082a8" : "#4da6d6";
    const waterDeep = night ? "#173754" : "#3a89ba";
    const bankCol = night ? "#3a4547" : "#8d8672";

    r(ctx, 18, 128, 112, 86, bankCol);
    r(ctx, 12, 138, 124, 66, bankCol);
    r(ctx, 20, 130, 108, 80, waterBase);
    r(ctx, 14, 140, 120, 60, waterBase);
    r(ctx, 32, 146, 82, 48, waterDeep);

    for (let i = 0; i < 6; i++) {
      const gx = 28 + ((i * 19 + Math.floor(t * 4)) % 88);
      const gy = 138 + (i % 4) * 16;
      r(ctx, gx, gy, 6, 1, night ? "#6ca4d4" : "#bae8ff");
    }

    if (state.rain) {
      const rx = 38 + (Math.floor(t * 10) % 70);
      const ry = 148 + (Math.floor(t * 7) % 44);
      r(ctx, rx, ry, 8, 1, "#d9f3ff");
      r(ctx, rx + 2, ry - 2, 4, 1, "#d9f3ff");
    }

    // Swimming Pond Duck (gentle ambient wildlife!)
    const duckX = 58 + Math.sin(t * 0.45) * 24;
    const duckY = 160 + Math.cos(t * 0.35) * 6;
    const duckDir = Math.cos(t * 0.45) >= 0 ? 1 : -1;
    r(ctx, duckX - 4, duckY - 3, 8, 4, "#fffdf5");
    r(ctx, duckX + (duckDir > 0 ? 2 : -4), duckY - 6, 4, 4, "#2c7a4b");
    r(ctx, duckX + (duckDir > 0 ? 5 : -6), duckY - 5, 2, 1, "#f5a623");

    const pads = [[38, 148], [88, 182], [58, 192]];
    pads.forEach(([lx, ly], i) => {
      r(ctx, lx, ly, 12, 7, night ? "#225c3c" : "#3ea35d");
      r(ctx, lx + 2, ly - 1, 8, 9, night ? "#225c3c" : "#3ea35d");
      d(ctx, lx + 9, ly + 3, waterBase);
      if ((i === 1 || seasonInfo.season === "summer") && !isWinter) {
        r(ctx, lx + 3, ly - 3, 5, 4, "#ff99b8");
        d(ctx, lx + 5, ly - 2, "#ffe066");
      }
    });

    // Seasonal Weeping Willow
    r(ctx, 14, 80, 10, 46, "#5e3e27");
    r(ctx, 16, 82, 4, 42, "#755034");
    const willowCol = night
      ? "#1b4a33"
      : isWinter ? "#94aeb8" : isAutumn ? "#c4842f" : "#438a4d";
    const willowLt = night
      ? "#286144"
      : isWinter ? "#dbeaf0" : isAutumn ? "#e6a844" : "#61ab5e";
    r(ctx, 2, 48, 46, 26, willowCol);
    r(ctx, 8, 40, 34, 12, willowLt);
    for (let vx = 4; vx <= 42; vx += 6) {
      const sway = Math.round(Math.sin(t * 1.6 + vx) * 1);
      r(ctx, vx + sway, 72, 3, 18 + (vx % 10), willowCol);
    }

    [[118, 124], [124, 128], [22, 200]].forEach(([rx, ry]) => {
      r(ctx, rx, ry, 1, 14, isAutumn ? "#8a7536" : "#2f6e3c");
      r(ctx, rx - 1, ry + 1, 3, 5, "#6b4226");
    });

    // Stone Bridge
    const brStone = night ? "#626a7a" : "#dfd4be";
    const brDark = night ? "#434957" : "#a89b84";
    r(ctx, 118, 154, 52, 16, brDark);
    r(ctx, 122, 148, 44, 18, brStone);
    r(ctx, 126, 144, 36, 6, brStone);
    if (isWinter && !night) r(ctx, 124, 142, 40, 2, "#f0f7fc");
    r(ctx, 120, 143, 48, 3, brDark);
    r(ctx, 120, 141, 4, 14, brDark);
    r(ctx, 164, 141, 4, 14, brDark);
    r(ctx, 134, 162, 20, 10, waterDeep);
  }

  function drawCottageAndPorch(ctx, state, t, seasonInfo) {
    const theme = SKY_THEMES[state.timeOfDay] || SKY_THEMES.day;
    const night = theme.isNight;
    const isWinter = seasonInfo.season === "winter";

    // Chimney + Extra cozy smoke
    r(ctx, 594, 24, 14, 28, night ? "#5c4a46" : "#a88d76");
    r(ctx, 592, 22, 18, 4, night ? "#473936" : "#87705c");
    const puffs = isWinter ? 4 : 3;
    for (let i = 0; i < puffs; i++) {
      const phase = (t * 0.55 + i * 0.28) % 1;
      const sx = 599 + Math.sin(t * 1.4 + i) * 3 + phase * 6;
      const sy = 18 - phase * 15;
      const alpha = (1 - phase) * 0.58;
      r(ctx, sx, sy, 5, 4, `rgba(240, 244, 248, ${alpha.toFixed(2)})`);
    }

    // Sloped Terracotta Roof (+ Snow dusting in Winter!)
    const roofMain = night ? "#4e3438" : "#9c4d43";
    const roofTile = night ? "#634348" : "#b86054";
    for (let step = 0; step < 12; step++) {
      r(ctx, 480 + step * 3, 66 - step * 2, 152 - step * 3, 3, step % 2 === 0 ? roofMain : roofTile);
    }
    if (isWinter) {
      for (let step = 0; step < 10; step += 2) {
        r(ctx, 482 + step * 3, 64 - step * 2, 146 - step * 3, 2, night ? "#9eb2c4" : "#f5faff");
      }
    }

    const wallCol = night ? "#5e574c" : "#ebd8b3";
    const wallTrim = night ? "#464038" : "#cbb48d";
    r(ctx, 488, 68, 144, 96, wallCol);
    r(ctx, 488, 68, 4, 96, wallTrim);
    for (let bx = 496; bx < 622; bx += 18) {
      r(ctx, bx, 80, 9, 4, wallTrim);
      r(ctx, bx + 6, 112, 8, 4, wallTrim);
    }

    // Climbing Ivy & Cottage Roses
    r(ctx, 492, 72, 14, 48, night ? "#1f4f32" : "#3a8749");
    r(ctx, 496, 86, 10, 42, night ? "#28633f" : "#4ca15a");
    if (!isWinter) {
      d(ctx, 498, 82, "#ff7c98");
      d(ctx, 494, 98, "#ff7c98");
      d(ctx, 502, 110, "#ffd966");
    }

    // Door & Leaded Window
    r(ctx, 504, 112, 26, 52, night ? "#3b2c25" : "#2f6b53");
    r(ctx, 507, 115, 20, 20, theme.warmWindows ? "#ffcf70" : "#8ec6e6");
    r(ctx, 516, 115, 2, 20, night ? "#3b2c25" : "#2f6b53");
    d(ctx, 525, 140, "#f3d37a");

    r(ctx, 554, 88, 44, 34, wallTrim);
    r(ctx, 558, 92, 36, 26, theme.warmWindows ? "#ffd678" : "#9bd1ed");
    r(ctx, 575, 92, 2, 26, wallTrim);
    r(ctx, 558, 104, 36, 2, wallTrim);
    if (theme.warmWindows) r(ctx, 554, 88, 44, 34, "rgba(255, 204, 92, 0.14)");

    // Porch Deck & Pillars
    const deckCol = night ? "#4a382b" : "#a8774e";
    const deckPlank = night ? "#3b2c21" : "#8c5f3b";
    r(ctx, 468, 164, 160, 62, deckCol);
    for (let py = 172; py < 226; py += 9) r(ctx, 468, py, 160, 1, deckPlank);
    r(ctx, 468, 224, 160, 4, deckPlank);
    r(ctx, 472, 142, 6, 82, deckPlank);
    r(ctx, 622, 142, 6, 82, deckPlank);

    // Striped Awning
    for (let ax = 466; ax < 632; ax += 12) {
      const isSage = ((ax - 466) / 12) % 2 === 0;
      const col = night ? (isSage ? "#245441" : "#8a8375") : (isSage ? "#2a7558" : "#fbf4e6");
      r(ctx, ax, 134, 12, 14, col);
      r(ctx, ax + 1, 148, 10, 3, col);
    }
    r(ctx, 466, 132, 166, 3, deckPlank);

    // Festive / Evening String Fairy Lights under awning!
    if (seasonInfo.holiday === "xmas" || theme.warmWindows) {
      const fColors = seasonInfo.holiday === "xmas"
        ? ["#ff4d5a", "#ffd95a", "#52e37d"]
        : ["#ffe380", "#ffd166", "#fff4b8"];
      for (let lx = 478; lx <= 618; lx += 14) {
        const idx = Math.floor((lx - 478) / 14);
        const lit = Math.sin(t * 3 + idx) > -0.3;
        if (lit) r(ctx, lx, 151, 2, 2, fColors[idx % fColors.length]);
      }
    }

    // Hanging Porch Lantern
    r(ctx, 488, 151, 2, 6, "#3a322d");
    r(ctx, 485, 157, 8, 9, "#2d2824");
    r(ctx, 487, 159, 4, 5, theme.warmWindows ? "#ffe074" : "#cfe3ed");
    if (theme.warmWindows) {
      const pulse = 0.18 + Math.sin(t * 3) * 0.04;
      r(ctx, 476, 152, 26, 22, `rgba(255, 214, 102, ${pulse.toFixed(2)})`);
    }

    // Seasonal Holiday Props on Porch Steps
    if (seasonInfo.holiday === "halloween" || seasonInfo.season === "autumn") {
      // Cute cozy autumn/Halloween pumpkin on left porch corner!
      r(ctx, 474, 212, 10, 8, "#e67322");
      r(ctx, 478, 210, 2, 2, "#356e32");
      if (seasonInfo.holiday === "halloween") {
        d(ctx, 476, 215, "#ffe46b");
        d(ctx, 481, 215, "#ffe46b");
        r(ctx, 477, 218, 4, 1, "#ffe46b");
      }
    }
    if (seasonInfo.holiday === "xmas") {
      // Miniature Festive Pine Tree with golden star!
      r(ctx, 608, 198, 4, 14, "#5c3b22");
      r(ctx, 602, 194, 16, 10, "#215c3a");
      r(ctx, 604, 186, 12, 8, "#297349");
      r(ctx, 607, 179, 6, 7, "#328a58");
      r(ctx, 609, 176, 2, 3, "#ffe066");
      d(ctx, 606, 191, "#ff4d5a");
      d(ctx, 612, 196, "#ffe066");
    }

    // Cozy Tea Table + Steaming Teapot + Two Teacups + Cake Stand
    r(ctx, 562, 188, 38, 14, night ? "#5c4232" : "#c79665");
    r(ctx, 564, 185, 34, 5, night ? "#e0d8cc" : "#fffcf5");
    r(ctx, 566, 202, 4, 10, deckPlank);
    r(ctx, 594, 202, 4, 10, deckPlank);
    r(ctx, 574, 178, 10, 7, "#2a699c");
    r(ctx, 577, 176, 4, 2, "#f3d37a");
    d(ctx, 572, 180, "#2a699c");
    d(ctx, 584, 180, "#2a699c");
    r(ctx, 567, 182, 4, 3, "#ffffff");
    r(ctx, 591, 182, 4, 3, "#ffffff");
    // Tiny scone plate!
    r(ctx, 586, 183, 4, 2, "#d9944e");
    const steamY = 174 - Math.floor((t * 4) % 7);
    d(ctx, 573 + Math.round(Math.sin(t * 2)), steamY, "rgba(255,255,255,0.65)");
    d(ctx, 575, steamY - 3, "rgba(255,255,255,0.45)");
  }

  // ---------------- 9x4 MEADOW SLOTS ----------------
  function drawMeadowGrid(ctx, state, t) {
    const theme = SKY_THEMES[state.timeOfDay] || SKY_THEMES.day;
    const night = theme.isNight;
    const soilCol = night ? "#3d2f24" : "#7a5b3e";
    const soilRing = night ? "#2b2119" : "#61462e";

    for (let row = 0; row < GRID.rows; row++) {
      for (let col = 0; col < GRID.cols; col++) {
        const cx = GRID.x0 + col * GRID.cw + 14;
        const cy = GRID.y0 + row * GRID.ch + 18;
        const plot = state.plots ? state.plots[row * GRID.cols + col] : null;

        r(ctx, cx - 9, cy + 2, 18, 7, soilRing);
        r(ctx, cx - 8, cy + 3, 16, 5, soilCol);

        if (!plot) continue;
        if (plot.type === "flower") drawWordFlower(ctx, cx, cy + 4, plot, t, night);
        else if (plot.type === "toy") drawToy(ctx, cx, cy + 4, plot.key, t, night, plot.inUse);
      }
    }

    if (state.messes && state.messes.length) {
      state.messes.forEach((m) => {
        r(ctx, m.x - 5, m.y - 2, 10, 4, "#5c4028");
        d(ctx, m.x - 4, m.y - 4, "#422c1a");
        d(ctx, m.x, m.y - 5, "#422c1a");
        d(ctx, m.x + 4, m.y - 4, "#422c1a");
        d(ctx, m.x - 2, m.y - 6, "#8fa844");
      });
    }
  }

  function drawWordFlower(ctx, x, y, plot, t, night) {
    const st = FLOWER_STYLES[plot.species] || FLOWER_STYLES.rose;
    const sway = Math.round(Math.sin(t * 2.1 + x * 0.1) * 1);
    const stage = plot.stage || 0;
    const wilting = plot.wilting;

    if (stage === 0) {
      r(ctx, x - 1, y - 5, 2, 5, st.stem);
      r(ctx, x - 4, y - 6, 3, 2, "#6ec768");
      r(ctx, x + 1, y - 7, 3, 2, "#6ec768");
      return;
    }

    r(ctx, x - 1, y - 13, 2, 13, wilting ? "#7c8549" : st.stem);
    r(ctx, x - 5, y - 7, 4, 2, wilting ? "#8f9656" : "#55ad58");
    r(ctx, x + 1, y - 9, 4, 2, wilting ? "#8f9656" : "#55ad58");

    if (stage === 1) {
      r(ctx, x - 3 + sway, y - 16, 6, 5, st.petal2);
      r(ctx, x - 2 + sway, y - 17, 4, 4, st.petal);
      return;
    }

    const bx = x + sway;
    const by = y - 16;
    const p1 = wilting ? "#b89598" : st.petal;
    const p2 = wilting ? "#d4b8ba" : st.petal2;
    r(ctx, bx - 5, by - 3, 10, 6, p1);
    r(ctx, bx - 3, by - 5, 6, 10, p1);
    r(ctx, bx - 3, by - 3, 6, 6, p2);
    r(ctx, bx - 2, by - 2, 4, 4, st.center);

    if (!wilting && Math.sin(t * 3 + x) > 0.72) {
      d(ctx, bx + 5, by - 5, night ? "#fff9b0" : "#ffffff");
    }
  }

  function drawToy(ctx, x, y, key, t, night, inUse) {
    if (key === "box") {
      r(ctx, x - 10, y - 11, 20, 13, night ? "#7a5e41" : "#c79a63");
      r(ctx, x - 10, y - 11, 20, 3, night ? "#5c442d" : "#a37844");
      r(ctx, x - 12, y - 11, 3, 5, "#b38750");
      r(ctx, x + 9, y - 11, 3, 5, "#b38750");
      r(ctx, x - 5, y - 5, 10, 3, "#2a6949");
      return;
    }
    if (key === "tree") {
      r(ctx, x - 9, y - 2, 18, 4, "#7a5233");
      r(ctx, x - 2, y - 22, 4, 21, "#8f6340");
      r(ctx, x - 10, y - 14, 12, 3, "#a87a52");
      r(ctx, x - 9, y - 24, 18, 4, "#d8c7a8");
      r(ctx, x - 9, y - 22, 18, 2, "#8c5f3b");
      return;
    }
    if (key === "yarn") {
      const jiggle = inUse ? Math.round(Math.sin(t * 10) * 1.5) : 0;
      r(ctx, x - 5 + jiggle, y - 8, 10, 8, "#d1415c");
      r(ctx, x - 4 + jiggle, y - 9, 8, 10, "#d1415c");
      r(ctx, x - 3 + jiggle, y - 7, 6, 2, "#f07c92");
      r(ctx, x + 4 + jiggle, y - 1, 5, 1, "#d1415c");
      return;
    }
    if (key === "cushion") {
      r(ctx, x - 10, y - 6, 20, 8, "#b8404b");
      r(ctx, x - 8, y - 7, 16, 8, "#d45964");
      r(ctx, x - 6, y - 5, 12, 2, "#f5d782");
      r(ctx, x - 2, y - 7, 4, 8, "#2c7356");
      return;
    }
    if (key === "bowl") {
      r(ctx, x - 8, y - 5, 16, 6, "#e8edf2");
      r(ctx, x - 7, y - 2, 14, 3, "#2f6b9c");
      r(ctx, x - 5, y - 6, 5, 2, "#d48d46");
      r(ctx, x + 1, y - 6, 5, 2, "#fffdf5");
    }
  }

  // ---------------- WILDLIFE GUESTS ----------------
  function drawWildlife(ctx, state, t) {
    const guests = state.wildlife || {};
    if (guests.frog) {
      const hop = Math.sin(t * 2.5) > 0.85 ? -2 : 0;
      const fx = 91;
      const fy = 179 + hop;
      r(ctx, fx - 4, fy - 4, 8, 5, "#47a84a");
      r(ctx, fx - 3, fy - 6, 2, 2, "#ffffff");
      r(ctx, fx + 1, fy - 6, 2, 2, "#ffffff");
      d(ctx, fx - 3, fy - 5, "#111111");
      d(ctx, fx + 2, fy - 5, "#111111");
    }
    if (guests.hedgehog) {
      const hx = 166 + Math.round(Math.sin(t * 0.6) * 5);
      const hy = 228;
      r(ctx, hx - 5, hy - 6, 10, 6, "#664935");
      r(ctx, hx - 4, hy - 8, 8, 3, "#4d3423");
      r(ctx, hx + 4, hy - 4, 4, 4, "#dfc2a3");
      d(ctx, hx + 7, hy - 3, "#1a1410");
      d(ctx, hx + 5, hy - 4, "#1a1410");
    }
    if (guests.bunny) {
      const hop = Math.sin(t * 3.1) > 0.78 ? -3 : 0;
      const bx = 452;
      const by = 114 + hop;
      r(ctx, bx - 4, by - 6, 8, 6, "#f5efe6");
      r(ctx, bx - 6, by - 4, 3, 3, "#ffffff");
      r(ctx, bx + 1, by - 11, 2, 5, "#f5efe6");
      r(ctx, bx + 3, by - 11, 2, 5, "#e8b4bc");
      d(ctx, bx + 3, by - 5, "#261c18");
    }
  }

  // ---------------- 10 COLLECTIBLE CAT SPRITES (GENTLE BOUNDED HOPS) ----------------
  function drawPet(ctx, pet, t) {
    const pal = PET_PALETTES[pet.id] || PET_PALETTES.earl_grey;
    const facing = pet.facing === -1 ? -1 : 1;
    const action = pet.action || "walk";
    const x = Math.round(pet.x);
    const y = Math.round(pet.y);

    if (action !== "peek") {
      r(ctx, x - 8, y - 1, 16, 3, "rgba(18, 22, 24, 0.22)");
    }

    ctx.save();
    ctx.translate(x * PX, y * PX);
    if (facing < 0) ctx.scale(-1, 1);

    const drawLocal = (lx, ly, lw, lh, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(lx) * PX, Math.round(ly) * PX, Math.round(lw) * PX, Math.round(lh) * PX);
    };

    const stride = action === "walk" ? Math.round(Math.sin(t * 9 + pet.seed) * 1.4) : 0;
    // Capped gentle 1-2px step bob or max 3px small play hop (realistic, never breaks walls!)
    const bob = action === "walk"
      ? Math.abs(Math.round(Math.sin(t * 9 + pet.seed)))
      : action === "play" ? Math.round(Math.max(-3, Math.sin(t * 6) * -2.5)) : 0;

    if (action === "peek") {
      drawCatHead(drawLocal, pal, 0, -14, t, pet.seed);
      ctx.restore();
      drawPetExtras(ctx, pet, t);
      return;
    }

    if (action === "sleep") {
      drawLocal(-8, -7, 15, 7, pal.coat);
      drawLocal(-6, -8, 11, 6, pal.coat);
      if (pal.belly) drawLocal(-5, -4, 8, 3, pal.belly);
      if (pal.ears === "folded") {
        drawLocal(2, -9, 3, 2, pal.shade);
        drawLocal(6, -9, 3, 2, pal.shade);
      } else {
        drawLocal(2, -10, 3, 3, pal.pattern === "points" ? pal.shade : pal.coat);
        drawLocal(5, -10, 3, 3, pal.pattern === "points" ? pal.shade : pal.coat);
      }
      drawLocal(3, -6, 2, 1, "#231d1a");
      drawLocal(6, -6, 2, 1, "#231d1a");
      ctx.restore();

      const zOff = (t * 4) % 8;
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.fillRect((x + 8) * PX, (y - 14 - zOff) * PX, 3 * PX, 1 * PX);
      ctx.fillRect((x + 9) * PX, (y - 13 - zOff) * PX, 1 * PX, 1 * PX);
      ctx.fillRect((x + 8) * PX, (y - 12 - zOff) * PX, 3 * PX, 1 * PX);
      drawPetExtras(ctx, pet, t);
      return;
    }

    const tailWag = Math.round(Math.sin(t * 5.2 + pet.seed) * 2);
    const tailCol = pal.pattern === "points" ? pal.shade : pal.coat;
    if (pal.fluffy) {
      drawLocal(-11, -10 + bob + tailWag * 0.4, 6, 4, tailCol);
      drawLocal(-12, -14 + bob + tailWag * 0.5, 4, 5, tailCol);
    } else {
      drawLocal(-10, -10 + bob + tailWag * 0.4, 5, 3, tailCol);
      drawLocal(-11, -13 + bob + tailWag * 0.5, 3, 4, tailCol);
    }

    drawLocal(-7, -9 + bob, 13, 7, pal.coat);
    drawLocal(-5, -5 + bob, 9, 3, pal.belly);
    if (pal.fluffy) drawLocal(-7, -8 + bob, 14, 5, pal.coat);

    if (pal.pattern === "tabby") {
      drawLocal(-5, -9 + bob, 2, 3, pal.shade);
      drawLocal(-1, -9 + bob, 2, 3, pal.shade);
      drawLocal(3, -9 + bob, 2, 3, pal.shade);
    } else if (pal.pattern === "calico") {
      drawLocal(-6, -9 + bob, 5, 4, pal.patchA);
      drawLocal(0, -8 + bob, 4, 4, pal.patchB);
    } else if (pal.pattern === "tuxedo") {
      drawLocal(3, -8 + bob, 3, 5, pal.belly);
    } else if (pal.pattern === "ticked") {
      drawLocal(-6, -9 + bob, 11, 2, pal.shade);
    } else if (pal.pattern === "bengal") {
      drawLocal(-5, -8 + bob, 2, 2, pal.shade);
      drawLocal(-1, -7 + bob, 2, 2, pal.shade);
      drawLocal(2, -8 + bob, 2, 2, pal.shade);
    }

    drawLocal(3, -9 + bob, 3, 2, pal.collar);

    const pawCol = pal.pattern === "points" ? pal.shade : pal.pattern === "tuxedo" ? pal.belly : pal.coat;
    drawLocal(-6 - stride, -2, 3, 2, pawCol);
    drawLocal(-1 + stride, -2, 3, 2, pawCol);
    drawLocal(3 - stride, -2, 3, 2, pawCol);

    drawCatHead(drawLocal, pal, 4, -15 + bob, t, pet.seed);

    ctx.restore();
    drawPetExtras(ctx, pet, t);
  }

  function drawCatHead(drawLocal, pal, hx, hy, t, seed) {
    drawLocal(hx - 4, hy, 9, 7, pal.coat);
    drawLocal(hx - 3, hy - 1, 7, 1, pal.coat);
    if (pal.fluffy) drawLocal(hx - 5, hy + 2, 11, 4, pal.coat);

    const earCol = pal.pattern === "points" || pal.pattern === "ticked" ? pal.shade : pal.coat;
    if (pal.ears === "folded") {
      drawLocal(hx - 4, hy - 1, 3, 2, earCol);
      drawLocal(hx + 2, hy - 1, 3, 2, earCol);
      drawLocal(hx - 5, hy + 1, 2, 2, pal.shade);
      drawLocal(hx + 4, hy + 1, 2, 2, pal.shade);
    } else if (pal.ears === "tall") {
      drawLocal(hx - 4, hy - 4, 3, 4, earCol);
      drawLocal(hx + 2, hy - 4, 3, 4, earCol);
      drawLocal(hx - 3, hy - 3, 1, 3, pal.earIn);
      drawLocal(hx + 3, hy - 3, 1, 3, pal.earIn);
    } else {
      drawLocal(hx - 4, hy - 3, 3, 3, earCol);
      drawLocal(hx + 2, hy - 3, 3, 3, earCol);
      drawLocal(hx - 3, hy - 2, 1, 2, pal.earIn);
      drawLocal(hx + 3, hy - 2, 1, 2, pal.earIn);
    }

    if (pal.pattern === "points") {
      drawLocal(hx - 2, hy + 2, 5, 4, pal.shade);
    } else if (pal.pattern === "calico") {
      drawLocal(hx - 4, hy, 4, 3, pal.patchA);
      drawLocal(hx + 2, hy, 3, 3, pal.patchB);
    } else if (pal.pattern === "tuxedo") {
      drawLocal(hx - 1, hy + 4, 4, 3, pal.belly);
    } else if (pal.pattern === "bengal") {
      drawLocal(hx - 1, hy, 2, 2, pal.shade);
    }

    const blinking = Math.sin(t * 1.1 + seed * 3) > 0.96;
    if (blinking) {
      drawLocal(hx - 2, hy + 3, 2, 1, "#1e1a18");
      drawLocal(hx + 2, hy + 3, 2, 1, "#1e1a18");
    } else {
      drawLocal(hx - 2, hy + 2, 2, 2, pal.eye);
      drawLocal(hx + 2, hy + 2, 2, 2, pal.eyeR || pal.eye);
      drawLocal(hx - 1, hy + 2, 1, 1, "#121212");
      drawLocal(hx + 3, hy + 2, 1, 1, "#121212");
    }

    drawLocal(hx + 1, hy + 4, 2, 1, "#f08596");
  }

  function drawPetExtras(ctx, pet, t) {
    const x = Math.round(pet.x);
    const y = Math.round(pet.y);

    if (pet.sparkle) {
      for (let i = 0; i < 3; i++) {
        const ang = t * 2.5 + i * 2.1;
        const sx = x + Math.cos(ang) * 11;
        const sy = y - 10 + Math.sin(ang * 1.3) * 6;
        d(ctx, sx, sy, "#ffe46b");
      }
    }

    if (pet.boopTimer > 0) {
      const hy = y - 22 - Math.round(Math.sin(t * 6) * 2);
      r(ctx, x - 3, hy, 2, 2, "#ff5c7a");
      r(ctx, x + 1, hy, 2, 2, "#ff5c7a");
      r(ctx, x - 2, hy + 1, 4, 2, "#ff5c7a");
      d(ctx, x, hy + 3, "#ff5c7a");
    }

    if (pet.cranky && pet.boopTimer <= 0) {
      const cy = y - 22;
      r(ctx, x - 3, cy - 2, 6, 5, "#fff4d6");
      d(ctx, x - 1, cy, "#d94336");
      d(ctx, x + 1, cy - 1, "#d94336");
      d(ctx, x, cy + 1, "#d94336");
    }
  }

  // ---------------- WORD-CALLING PLANT BUBBLES (MAX 3 CALM BUBBLES) ----------------
  function drawFlowerCalloutBubbles(ctx, bubbles) {
    if (!bubbles || !bubbles.length) return;
    ctx.save();
    ctx.font = "bold 14px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textBaseline = "middle";

    bubbles.slice(0, 3).forEach((b) => {
      const text = (b.word || "").slice(0, 22);
      const sub = (b.def || "").slice(0, 12);
      const label = sub ? `${text} · ${sub}` : text;
      const metrics = ctx.measureText(label);
      const bw = Math.min(200, Math.max(76, Math.ceil(metrics.width) + 18));
      const bh = 26;

      // Clamp cleanly inside world pixel edges
      const px = Math.max(6, Math.min(WORLD_W * PX - bw - 6, Math.round(b.x * PX - bw / 2)));
      const py = Math.max(8, Math.round(b.y * PX - 38));
      const alpha = Math.min(1, b.alpha != null ? b.alpha : 0.94);

      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(255, 252, 245, 0.95)";
      ctx.strokeStyle = "#2b7355";
      ctx.lineWidth = 2;

      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(px, py, bw, bh, 8);
      } else {
        ctx.rect(px, py, bw, bh);
      }
      ctx.fill();
      ctx.stroke();

      // Tiny tail pointer
      ctx.fillStyle = "#2b7355";
      ctx.fillRect(Math.round(b.x * PX - 2), py + bh, 4, 4);

      ctx.fillStyle = "#1b3a2e";
      ctx.fillText(label, px + 9, py + bh / 2 + 1, bw - 16);
    });
    ctx.restore();
  }

  // ---------------- SEASONAL WEATHER & AMBIENT PARTICLES ----------------
  function drawWeatherAndParticles(ctx, state, t, seasonInfo) {
    const theme = SKY_THEMES[state.timeOfDay] || SKY_THEMES.day;

    if (theme.tint) {
      ctx.fillStyle = theme.tint;
      ctx.fillRect(0, 0, WORLD_W * PX, WORLD_H * PX);
    }

    // Holiday Valentine floating hearts
    if (seasonInfo.holiday === "valentine" && !state.rain) {
      for (let i = 0; i < 6; i++) {
        const hx = 140 + ((i * 75 + Math.sin(t + i) * 18) % 360);
        const hy = ((220 - t * 14 + i * 38) % 160) + 40;
        r(ctx, hx, hy, 2, 2, "#ff7899");
        r(ctx, hx + 2, hy, 2, 2, "#ff7899");
        d(ctx, hx + 1, hy + 2, "#ff7899");
      }
    }

    if (!state.rain) {
      if (seasonInfo.season === "winter") {
        // Gentle drifting winter snowflakes!
        for (let i = 0; i < 24; i++) {
          const sx = ((i * 31 + t * 9 + Math.sin(t * 1.4 + i) * 6) % (WORLD_W + 16)) - 8;
          const sy = ((i * 23 + t * 15) % (WORLD_H - 12)) + 6;
          r(ctx, sx, sy, 2, 2, "rgba(244, 250, 255, 0.85)");
        }
      } else if (seasonInfo.season === "autumn") {
        // Drifting golden/maple autumn leaves!
        for (let i = 0; i < 12; i++) {
          const lx = ((i * 59 + t * 16) % (WORLD_W + 20)) - 10;
          const ly = ((i * 39 + t * 10 + Math.sin(t * 2.2 + i) * 8) % (WORLD_H - 25)) + 16;
          r(ctx, lx, ly, 3, 2, i % 2 === 0 ? "#e68a2e" : "#c94c38");
        }
      } else if (!theme.isNight) {
        // Spring blossoms & Summer butterflies
        for (let i = 0; i < 9; i++) {
          const px = ((i * 77 + t * (14 + (i % 3) * 3)) % (WORLD_W + 20)) - 10;
          const py = ((i * 43 + t * 8 + Math.sin(t * 2 + i) * 7) % (WORLD_H - 30)) + 20;
          r(ctx, px, py, 2, 1, i % 2 === 0 ? "#ffb6c9" : "#ffe6ee");
        }
        // Two fluttering meadow butterflies
        for (let bi = 0; bi < 2; bi++) {
          const bx = 220 + bi * 140 + Math.sin(t * 0.9 + bi * 2) * 38;
          const by = 148 + bi * 28 + Math.cos(t * 1.6 + bi) * 14;
          const wing = Math.sin(t * 14 + bi) > 0 ? 2 : 1;
          r(ctx, bx - wing, by, wing * 2 + 1, 2, bi === 0 ? "#ffd966" : "#80d8ff");
        }
      }
    }

    if (theme.isNight && !state.rain && seasonInfo.season !== "winter") {
      for (let i = 0; i < 10; i++) {
        const fx = 160 + ((i * 43 + Math.sin(t * 0.9 + i) * 22) % 320);
        const fy = 110 + ((i * 29 + Math.cos(t * 1.1 + i) * 16) % 120);
        if (Math.sin(t * 3 + i * 1.7) > 0) r(ctx, fx, fy, 2, 2, "#dfff80");
      }
    }

    if (state.rain) {
      ctx.fillStyle = "rgba(45, 70, 98, 0.16)";
      ctx.fillRect(0, 0, WORLD_W * PX, WORLD_H * PX);
      for (let i = 0; i < 52; i++) {
        const rx = ((i * 37 + Math.floor(t * 85)) % (WORLD_W + 40)) - 20;
        const ry = ((i * 53 + Math.floor(t * 170)) % (WORLD_H + 20)) - 10;
        r(ctx, rx, ry, 1, 5, "rgba(186, 224, 255, 0.72)");
      }
    }
  }

  // ---------------- PUBLIC SCENE RENDERER ----------------
  function renderScene(ctx, state) {
    ctx.imageSmoothingEnabled = false;
    const t = state.time || 0;
    const seasonInfo = getSeasonInfo(state.virtualNowMs);

    drawSkyAndHills(ctx, state, t, seasonInfo);
    drawMeadowGround(ctx, state, seasonInfo);
    drawPondAndBridge(ctx, state, t, seasonInfo);
    drawCottageAndPorch(ctx, state, t, seasonInfo);
    drawMeadowGrid(ctx, state, t);
    drawWildlife(ctx, state, t);

    const pets = (state.pets || []).slice().sort((a, b) => a.y - b.y);
    pets.forEach((pet) => drawPet(ctx, pet, t));

    drawWeatherAndParticles(ctx, state, t, seasonInfo);
    drawFlowerCalloutBubbles(ctx, state.callouts || []);
  }

  function drawPetPortrait(canvasEl, petId) {
    if (!canvasEl) return;
    const ctx = canvasEl.getContext("2d");
    if (!ctx) return;
    canvasEl.width = 54;
    canvasEl.height = 54;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 54, 54);

    const pal = PET_PALETTES[petId] || PET_PALETTES.earl_grey;
    const scale = 3;
    const drawLocal = (lx, ly, lw, lh, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(lx * scale), Math.round(ly * scale), Math.round(lw * scale), Math.round(lh * scale));
    };

    ctx.fillStyle = "rgba(0,0,0,0.03)";
    ctx.fillRect(3, 3, 48, 48);

    drawLocal(5, 11, 8, 5, pal.coat);
    drawLocal(6, 12, 5, 4, pal.belly);
    drawLocal(6, 11, 6, 1.5, pal.collar);
    drawCatHead(drawLocal, pal, 9, 5, 0, 1);
  }

  global.TeaGardenArt = {
    WORLD_W,
    WORLD_H,
    PX,
    GRID,
    ZONES,
    WALK_BOUNDS,
    SKY_ORDER,
    FLOWER_STYLES,
    TOY_STYLES,
    PET_PALETTES,
    getSeasonInfo,
    renderScene,
    drawPetPortrait,
  };
})(window);