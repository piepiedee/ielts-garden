#!/usr/bin/env node
"use strict";
/* =========================================================
   tests/sweep.js — IELTS Tea Garden CDP 扫测脚本 (Phase 1)
   纯 Node 22 + 内置 WebSocket，零依赖。无头 Edge + 真实鼠标事件。
   用法: node tests/sweep.js   (APP_URL 可用环境变量覆盖，默认 8125)
   ========================================================= */
const { spawn, execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const os = require("os");

const APP_URL = process.env.APP_URL || "http://localhost:8125/index.html";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const CDP_PORT = Number(process.env.CDP_PORT || 9333);
const VIEWPORT = { width: 390, height: 844 };
const SHOT_DIR = path.join(__dirname, "reports", "shots");
const REPORT_DIR = path.join(__dirname, "reports");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- tiny CDP client ----------
class CDP {
  constructor(ws) { this.ws = ws; this.seq = 0; this.pending = new Map(); this.eventHandlers = {}; }
  send(method, params = {}) {
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, fn) { this.eventHandlers[method] = fn; }
  feed(raw) {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    if (msg.id !== undefined && this.pending.has(msg.id)) {
      const p = this.pending.get(msg.id);
      this.pending.delete(msg.id);
      if (msg.error) p.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      else p.resolve(msg.result);
    } else if (msg.method && this.eventHandlers[msg.method]) {
      try { this.eventHandlers[msg.method](msg.params); } catch (e) { /* ignore handler errors */ }
    }
  }
}

function openWebSocket(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    ws.onopen = () => resolve(ws);
    ws.onerror = (e) => reject(new Error("ws error: " + (e.message || e.type)));
  });
}

async function waitForTarget(port, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === "page");
      if (page) return page;
    } catch { /* not up yet */ }
    await sleep(250);
  }
  throw new Error("No page target appeared within " + timeoutMs + "ms");
}

// ---------- main ----------
async function main() {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "ielts-sweep-"));
  const consoleErrors = [];
  const results = { views: [], modals: [], drawers: [], search: null, bulletin: null, consoleErrors };
  let edgeProc = null;

  edgeProc = spawn(EDGE, [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    "--remote-debugging-port=" + CDP_PORT,
    "--user-data-dir=" + userDataDir,
    "--window-size=" + VIEWPORT.width + "," + VIEWPORT.height,
    "about:blank",
  ], { detached: true, stdio: "ignore" });
  edgeProc.unref();

  const target = await waitForTarget(CDP_PORT);
  const ws = await openWebSocket(target.webSocketDebuggerUrl);
  const cdp = new CDP(ws);
  ws.onmessage = (ev) => cdp.feed(ev.data);
  ws.onclose = () => {};

  await cdp.send("Runtime.enable");
  await cdp.send("Page.enable");
  await cdp.send("Log.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: VIEWPORT.width, height: VIEWPORT.height, deviceScaleFactor: 1, mobile: true });
  cdp.on("Runtime.exceptionThrown", (p) => {
    consoleErrors.push({ kind: "exception", text: p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || "unknown", url: p.exceptionDetails?.url });
  });
  cdp.on("Runtime.consoleAPICalled", (p) => {
    if (p.type === "error") {
      const text = (p.args || []).map((a) => a.description ?? a.value ?? "").join(" ");
      consoleErrors.push({ kind: "console.error", text });
    }
  });
  cdp.on("Log.entryAdded", (p) => {
    if (p.entry?.level === "error") consoleErrors.push({ kind: "log", text: p.entry.text, url: p.entry.url });
  });

  // ---------- helpers ----------
  const evalJs = async (expr) => {
    const r = await cdp.send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: false });
    if (r.exceptionDetails) throw new Error("eval error: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  };
  const rectOf = async (sel) => evalJs(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { x: r.x + r.width/2, y: r.y + r.height/2, w: r.width, h: r.height, visible: cs.display !== "none" && cs.visibility !== "hidden" && r.width>0 && r.height>0 }; })()`);
  // real click via CDP mouse events; returns what elementFromPoint says is on top (overlay diagnostics)
  const realClick = async (sel) => {
    const r = await rectOf(sel);
    if (!r) return { ok: false, reason: "selector not found" };
    if (!r.visible) return { ok: false, reason: "element not visible", rect: r };
    const topEl = await evalJs(`(() => { const el = document.elementFromPoint(${r.x}, ${r.y}); return el ? (el.id ? "#"+el.id : el.className ? "."+String(el.className).split(" ")[0] : el.tagName) : null; })()`);
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: r.x, y: r.y });
    await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: r.x, y: r.y, button: "left", clickCount: 1 });
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: r.x, y: r.y, button: "left", clickCount: 1 });
    return { ok: true, rect: r, topAtPoint: topEl };
  };
  const screenshot = async (name) => {
    const r = await cdp.send("Page.captureScreenshot", { format: "png" });
    const file = path.join(SHOT_DIR, name + ".png");
    fs.writeFileSync(file, Buffer.from(r.data, "base64"));
    return file;
  };
  const hasHidden = async (id) => evalJs(`(() => { const el = document.getElementById(${JSON.stringify(id)}); return el ? el.classList.contains("hidden") : null; })()`);
  const isActiveView = async (id) => evalJs(`(() => { const el = document.getElementById(${JSON.stringify(id)}); if (!el) return { exists: false }; const cs = getComputedStyle(el); return { exists: true, active: el.classList.contains("active"), display: cs.display, h: Math.round(el.getBoundingClientRect().height) }; })()`);
  // dismiss the top bulletin bar (fixed overlay z-120) with a real click if visible
  const dismissBulletin = async () => {
    const hidden = await hasHidden("bulletinBar");
    if (hidden === false) {
      const c = await realClick("#bulletinBar");
      await sleep(300);
      const after = await hasHidden("bulletinBar");
      return { wasVisible: true, clicked: c.ok, dismissed: after === true, topAtPoint: c.topAtPoint || null };
    }
    return { wasVisible: false, clicked: false, dismissed: true };
  };

  // ---------- load app ----------
  await cdp.send("Page.navigate", { url: APP_URL });
  await sleep(2500); // boot + fetch vocab.json

  // ---------- 1. VIEWS (real nav clicks; each involves a real switch) ----------
  // order: practice, games, garden, dict(via search pill), stats(via quick-drop)
  const viewPlan = [
    { tab: "practice", trigger: '.nav-btn[data-tab="practice"]', view: "view-practice" },
    { tab: "games", trigger: '.nav-btn[data-tab="games"]', view: "view-games" },
    { tab: "garden", trigger: '.nav-btn[data-tab="garden"]', view: "view-garden" },
    { tab: "dict", trigger: "#navSearchBtn", view: "view-dict" },
  ];
  for (const v of viewPlan) {
    const clickRes = await realClick(v.trigger);
    await sleep(600);
    const state = await isActiveView(v.view);
    const shot = await screenshot("view_" + v.tab);
    const pass = clickRes.ok && state.exists && state.active && state.display !== "none";
    results.views.push({ tab: v.tab, clicked: clickRes.ok, clickReason: clickRes.reason || "", topAtPoint: clickRes.topAtPoint || "", view: state, pass, shot });
  }
  // stats: two-step real flow — open quick drop (topQuickBtn) then click qsStatsBtn
  await dismissBulletin(); // ensure top bar is not covered by the bulletin overlay
  const quickOpen = await realClick("#topQuickBtn");
  await sleep(400);
  const dropOpened = (await hasHidden("quickSettingsDrop")) === false;
  const statsClick = dropOpened ? await realClick("#qsStatsBtn") : { ok: false, reason: "quick drop did not open" };
  await sleep(600);
  const statsState = await isActiveView("view-stats");
  const statsShot = await screenshot("view_stats");
  const statsPass = quickOpen.ok && dropOpened && statsClick.ok && statsState.exists && statsState.active;
  results.views.push({ tab: "stats", clicked: quickOpen.ok && statsClick.ok, clickReason: dropOpened ? "" : "quick drop did not open", topAtPoint: quickOpen.topAtPoint || "", view: statsState, pass: statsPass, shot: statsShot, note: "two-step: topQuickBtn -> qsStatsBtn" });

  // ---------- 2. MODALS (open programmatically -> real-click close button -> backdrop) ----------
  // backdrop handler exists for all EXCEPT gameModal (by design: game modal needs explicit close)
  const modals = [
    { id: "podcastModal", close: "#closePodcastModalBtn", backdrop: true },
    { id: "catRosterModal", close: "#closeCatRosterBtn", backdrop: true },
    { id: "gameModal", close: "#closeGameModalBtn", backdrop: false },
    { id: "historyModal", close: "#closeHistoryModalBtn", backdrop: true },
    { id: "infoModal", close: "#closeInfoModalBtn", backdrop: true },
  ];
  for (const m of modals) {
    const rec = { id: m.id, opened: false, closedByButton: false, closedByBackdrop: null, backdropExpected: m.backdrop, error: null };
    try {
      await evalJs(`document.getElementById(${JSON.stringify(m.id)}).classList.remove("hidden")`);
      await sleep(250);
      rec.opened = (await hasHidden(m.id)) === false;
      const c = await realClick(m.close);
      await sleep(250);
      rec.closedByButton = c.ok && (await hasHidden(m.id)) === true;
      if (!rec.closedByButton) rec.error = c.ok ? "close button did not hide modal" : "close button not clickable: " + c.reason;
      if (m.backdrop && rec.opened) {
        await evalJs(`document.getElementById(${JSON.stringify(m.id)}).classList.remove("hidden")`);
        await sleep(150);
        await evalJs(`document.getElementById(${JSON.stringify(m.id)}).dispatchEvent(new MouseEvent("click", { bubbles: true }))`);
        await sleep(200);
        rec.closedByBackdrop = (await hasHidden(m.id)) === true;
      } else if (!m.backdrop) {
        rec.closedByBackdrop = null; // N/A — no backdrop handler by design
      }
    } catch (e) { rec.error = String(e); }
    results.modals.push(rec);
  }

  // ---------- 3. DRAWERS (scroll into view, real toggle clicks; only assert "closed" after "opened") ----------
  const drawers = results.drawers; // push into the SAME array results references
  const scrollIntoView = async (sel) => {
    await evalJs(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (el) el.scrollIntoView({ block: "center", behavior: "instant" }); })()`);
    await sleep(250);
  };
  const drawerTest = async (id, toggleSel) => {
    const rec = { id, toggle: toggleSel, toggleFound: false, opened: false, closedAfterReopen: false, pass: false, error: null, rectY: null, topAtPoint: null };
    await scrollIntoView(toggleSel); // bring below-the-fold toggles (stats view) into the viewport
    const r = await rectOf(toggleSel);
    rec.toggleFound = !!r;
    if (r) rec.rectY = Math.round(r.y);
    if (r && r.visible) {
      const c1 = await realClick(toggleSel);
      rec.topAtPoint = c1.topAtPoint || null;
      await sleep(350);
      rec.opened = (await hasHidden(id)) === false;
      const c2 = await realClick(toggleSel);
      await sleep(350);
      rec.closedAfterReopen = rec.opened && (await hasHidden(id)) === true;
      rec.pass = rec.opened && rec.closedAfterReopen;
      if (!rec.opened) rec.error = "toggle click did not open (topAtPoint=" + (rec.topAtPoint || "?") + ", rectY=" + rec.rectY + ")";
    } else {
      rec.error = r ? "toggle not visible (rectY=" + rec.rectY + ")" : "toggle not found";
    }
    drawers.push(rec);
    return rec;
  };

  // 3a. quickSettingsDrop — top bar (dismiss bulletin first)
  await dismissBulletin();
  await drawerTest("quickSettingsDrop", "#topQuickBtn");
  // 3b. searchDropdown — nav pill (always visible)
  await drawerTest("searchDropdown", "#searchDropToggle");
  // 3c. advControlsDrawer + secretCheatDrawer — inside scrollable view-stats; navigate there, drawerTest scrolls the fold
  await dismissBulletin();
  await realClick("#topQuickBtn"); await sleep(350); // open quick drop
  await realClick("#qsStatsBtn"); await sleep(600);  // -> stats view (closes drop)
  await drawerTest("advControlsDrawer", "#advControlsToggle");
  await drawerTest("secretCheatDrawer", "#secretDoorToggle");

  // ---------- 4. SEARCH (real typing into #searchInput, check #wordList) ----------
  try {
    await realClick("#navSearchBtn"); await sleep(500); // ensure dict view + focus path
    await evalJs(`(() => { const el = document.getElementById("searchInput"); el.value = ""; el.focus(); })()`);
    await cdp.send("Input.insertText", { text: "ability" });
    await sleep(1000); // debounce + render
    const state = await evalJs(`(() => {
      const inp = document.getElementById("searchInput");
      const list = document.getElementById("wordList");
      const meta = document.getElementById("resultMeta");
      const clear = document.getElementById("clearSearchBtn");
      return {
        inputValue: inp ? inp.value : null,
        wordListCount: list ? list.children.length : -1,
        metaText: meta ? meta.textContent.trim().slice(0, 80) : null,
        clearVisible: clear ? !clear.classList.contains("hidden") : null,
      };
    })()`);
    const shot = await screenshot("search_ability");
    results.search = { ...state, pass: state.wordListCount > 0, shot };
  } catch (e) { results.search = { error: String(e), pass: false }; }

  // ---------- 5. bulletin dismiss behavior (real click) ----------
  try {
    const b = await dismissBulletin();
    results.bulletin = b;
  } catch (e) { results.bulletin = { error: String(e) }; }

  await screenshot("final_state");

  // ---------- summary ----------
  const viewsOk = results.views.filter((v) => v.pass).length;
  const modalsOk = results.modals.filter((m) => m.opened && m.closedByButton && (m.backdrop ? m.closedByBackdrop === true : true)).length;
  const drawersOk = results.drawers.filter((d) => d.pass).length;
  const summary = {
    date: new Date().toISOString(),
    url: APP_URL,
    views: `${viewsOk}/${results.views.length}`,
    modals: `${modalsOk}/${results.modals.length}`,
    drawers: `${drawersOk}/${results.drawers.length}`,
    search: results.search && results.search.pass ? "PASS" : "FAIL",
    consoleErrorCount: consoleErrors.length,
    allPass: viewsOk === results.views.length && modalsOk === results.modals.length && drawersOk === results.drawers.length && results.search && results.search.pass && consoleErrors.length === 0,
  };

  const jsonPath = path.join(REPORT_DIR, "sweep_" + new Date().toISOString().slice(0, 10) + ".json");
  fs.writeFileSync(jsonPath, JSON.stringify({ summary, results, consoleErrors }, null, 2));
  let md = "# 扫测报告 " + summary.date + "\n\nURL: " + APP_URL + "\n\n";
  md += "## 摘要\n- 视图: " + summary.views + "\n- 弹层: " + summary.modals + "\n- 抽屉: " + summary.drawers + "\n- 搜索: " + summary.search + "\n- 控制台报错: " + summary.consoleErrorCount + "\n- 全部通过: " + (summary.allPass ? "✅" : "❌") + "\n\n";
  md += "## 视图\n| tab | 点击 | 触发器顶层元素 | 视图 active | 截图 | 备注 |\n|---|---|---|---|---|---|\n";
  for (const v of results.views) md += `| ${v.tab} | ${v.clicked ? "✓" : "✗ " + v.clickReason} | ${v.topAtPoint || "-"} | ${v.view.exists ? (v.view.active ? "✓" : "✗ 未激活") : "✗ 不存在"} | ${path.basename(v.shot)} | ${v.note || ""} |\n`;
  md += "\n## 弹层\n| id | 打开 | 按钮关闭 | 遮罩关闭 | 备注 |\n|---|---|---|---|---|\n";
  for (const m of results.modals) md += `| ${m.id} | ${m.opened ? "✓" : "✗"} | ${m.closedByButton ? "✓" : "✗"} | ${m.closedByBackdrop === null ? "N/A(设计)" : m.closedByBackdrop ? "✓" : "✗"} | ${m.error || ""} |\n`;
  md += "\n## 抽屉\n| id | 触发器 | 找到 | 打开 | 再点关闭 | 备注 |\n|---|---|---|---|---|---|\n";
  for (const d of results.drawers) md += `| ${d.id} | ${d.toggle} | ${d.toggleFound ? "✓" : "✗"} | ${d.opened ? "✓" : "✗"} | ${d.closedAfterReopen ? "✓" : "✗"} | ${d.error || ""} |\n`;
  md += "\n## 搜索\n" + JSON.stringify(results.search) + "\n";
  md += "\n## 公告栏\n" + JSON.stringify(results.bulletin) + "\n";
  md += "\n## 控制台报错 (" + consoleErrors.length + ")\n";
  for (const e of consoleErrors.slice(0, 30)) md += "- " + (e.kind || "") + ": " + String(e.text).slice(0, 200) + "\n";
  const mdPath = path.join(REPORT_DIR, "sweep_" + new Date().toISOString().slice(0, 10) + ".md");
  fs.writeFileSync(mdPath, md);

  ws.close();
  try { execSync(`taskkill /F /T /PID ${edgeProc.pid}`, { stdio: "ignore" }); } catch { }
  try { execSync(`rmdir /S /Q "${userDataDir}"`, { stdio: "ignore" }); } catch { }

  console.log("=== SWEEP SUMMARY ===");
  console.log(JSON.stringify(summary, null, 2));
  console.log("report: " + mdPath);
  process.exit(summary.allPass ? 0 : 2);
}

main().catch((e) => { console.error("FATAL:", e); process.exit(1); });