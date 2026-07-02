// World Cup scoreboard widget — see docs/API.md for the full control surface.
// Everything is driven through `window.api`; the UI has no built-in controls.

import { TEAMS_DB } from "./teams.js";

const {
  getCurrentWindow,
  currentMonitor,
  PhysicalPosition,
  LogicalSize,
} = window.__TAURI__.window;

// Load torph lazily so a failure here can never break the rest of the app.
// Vendored file: no bundler in this project, so bare "torph" can't resolve.
let TextMorphCtor = null;
import("./vendor/torph.mjs")
  .then((m) => {
    TextMorphCtor = m.TextMorph;
    renderClock(); // upgrade the plain clock to the morphing one
  })
  .catch((e) => console.error("torph failed to load:", e));

// Keep in sync with the window size in tauri.conf.json.
const CARD_WIDTH = 680;
const CARD_HEIGHT = 130;
const FRAME_TOP = 32; // .frame top at scale 1 (integer -> grid-aligned, crisp)

// --- State -------------------------------------------------------------------
const state = {
  teams: {
    home: { code: "USA", ...TEAMS_DB.USA },
    away: { code: "BIH", ...TEAMS_DB.BIH },
  },
  score: { home: 0, away: 0 },
  clock: {
    remaining: 28 * 60 + 58, // seconds left on the countdown
    running: false,
    half: false, // showing "HT" instead of the clock
    interval: null,
  },
  extra: 0, // added minutes; 0 = extra-time tab hidden
  pens: {
    active: false,
    home: Array(5).fill("none"), // "none" | "scored" | "missed"
    away: Array(5).fill("none"),
  },
};

// --- Rendering -----------------------------------------------------------------
function applyTeams() {
  const set = (sel, prop, val) => {
    const el = document.querySelector(sel);
    if (el) el[prop] = val;
  };
  set(".code-home", "textContent", state.teams.home.code);
  set(".code-away", "textContent", state.teams.away.code);
  set(".flag-home", "src", state.teams.home.flag);
  set(".flag-away", "src", state.teams.away.flag);

  const bar = document.querySelector(".rect1");
  if (bar) {
    bar.style.setProperty("--home-color", state.teams.home.color);
    bar.style.setProperty("--away-color", state.teams.away.color);
  }
}

function renderScore() {
  document.querySelector(".score-home").textContent = state.score.home;
  document.querySelector(".score-away").textContent = state.score.away;
}

function fmtClock(total) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

// Torph morphs the clock text character-by-character on each update.
let clockMorph = null;

function renderClock() {
  const el = document.querySelector(".countdown");
  const text = state.clock.half ? "HT" : fmtClock(state.clock.remaining);
  try {
    if (TextMorphCtor) {
      if (!clockMorph) {
        clockMorph = new TextMorphCtor({
          element: el,
          duration: 450,
          ease: "cubic-bezier(0.19, 1, 0.22, 1)",
        });
      }
      clockMorph.update(text);
    } else {
      el.textContent = text; // plain until torph is ready / if it fails
    }
  } catch (e) {
    console.error("clock morph failed:", e);
    el.textContent = text;
  }
}

function renderExtra() {
  const el = document.querySelector(".extra");
  if (state.extra > 0) {
    el.textContent = `+${state.extra}`;
    el.classList.add("show");
  } else {
    el.classList.remove("show");
  }
}

function renderPens() {
  document
    .querySelector(".frame")
    .classList.toggle("pens-out", state.pens.active);
  for (const side of ["home", "away"]) {
    const dots = document.querySelectorAll(`.pen-${side} .pen-dot`);
    state.pens[side].forEach((result, i) => {
      dots[i].classList.toggle("scored", result === "scored");
      dots[i].classList.toggle("missed", result === "missed");
    });
    document.querySelector(`.pen-${side} .pen-count`).textContent = state.pens[
      side
    ].filter((r) => r === "scored").length;
  }
}

// --- Clock ----------------------------------------------------------------------
function tick() {
  if (state.clock.remaining > 0) {
    state.clock.remaining -= 1;
    renderClock();
  } else {
    stopClock();
  }
}

function startClock() {
  if (state.clock.running) return;
  state.clock.running = true;
  state.clock.half = false; // starting clears halftime
  state.clock.interval = setInterval(tick, 1000);
  renderClock();
}

function stopClock() {
  state.clock.running = false;
  if (state.clock.interval) {
    clearInterval(state.clock.interval);
    state.clock.interval = null;
  }
}

// --- Goal effect ------------------------------------------------------------------
// Tab down -> panel collapse to center -> green morph -> GOOOAL sweep -> reverse.
let goalPlaying = false;

function playGoalEffect() {
  if (goalPlaying) return false;
  goalPlaying = true;
  const frame = document.querySelector(".frame");
  const goalText = document.querySelector(".goal-text");

  frame.classList.add("goal-1", "goal-2");
  setTimeout(() => goalText.classList.add("show"), 1100);
  setTimeout(() => goalText.classList.remove("show"), 3200);
  setTimeout(() => frame.classList.remove("goal-1", "goal-2"), 3400);
  setTimeout(() => (goalPlaying = false), 4500);
  return true;
}

// --- Public API -------------------------------------------------------------------
// The single control surface for the backend. See docs/API.md.
const api = {
  // -- match setup --
  /** Set both teams (and optionally the round label) in one call. */
  setMatch({ home, away, round } = {}) {
    if (home) api.setTeam("home", home);
    if (away) api.setTeam("away", away);
    if (round) api.setRound(round);
    return api.getState();
  },

  /** side: "home"|"away", code: FIFA code present in TEAMS_DB (e.g. "FRA"). */
  setTeam(side, code) {
    if (!TEAMS_DB[code]) throw new Error(`unknown team code: ${code}`);
    state.teams[side] = { code, ...TEAMS_DB[code] };
    applyTeams();
  },

  /** Text on the top tab, e.g. "FIFA WORLD CUP 2026 - ROUND OF 16". */
  setRound(text) {
    document.querySelector(".rect4").textContent = text;
  },

  // -- score --
  /** Goal for side ("home"|"away"): plays the full effect and bumps the score.
      Pass {effect:false} to bump silently. Returns false if an effect is
      already playing (the goal is still counted). */
  goal(side, { effect = true } = {}) {
    state.score[side] += 1;
    renderScore();
    return effect ? playGoalEffect() : true;
  },

  /** Hard-set the scoreline (no effect). */
  setScore(home, away) {
    state.score.home = home;
    state.score.away = away;
    renderScore();
  },

  // -- clock --
  /** Set the countdown, in seconds (e.g. 45*60). Does not start it. */
  setClock(seconds) {
    state.clock.remaining = Math.max(0, Math.round(seconds));
    state.clock.half = false;
    renderClock();
  },

  /** Start/stop the 1s countdown. start() also clears halftime. */
  startClock,
  stopClock,

  /** Show "HT" instead of the clock (stops it). startClock() resumes. */
  halftime() {
    stopClock();
    state.clock.half = true;
    renderClock();
  },

  // -- extra time --
  /** Added minutes; the red "+N" tab slides out. 0 slides it away. */
  setExtra(minutes) {
    state.extra = Math.max(0, Math.round(minutes));
    renderExtra();
  },

  // -- penalty shootout --
  /** Slide the trays out (true) or away (false; also resets the shootout). */
  penalties(show) {
    state.pens.active = !!show;
    if (!show) {
      state.pens.home.fill("none");
      state.pens.away.fill("none");
    }
    renderPens();
  },

  /** Record the next kick for side: scored=true (green) / false (red miss).
      Returns the slot index used, or -1 if all five are taken. */
  penalty(side, scored) {
    if (!state.pens.active) return -1;
    const i = state.pens[side].indexOf("none");
    if (i === -1) return -1;
    state.pens[side][i] = scored ? "scored" : "missed";
    renderPens();
    return i;
  },

  /** Clear all kicks, keep the trays out. */
  resetPenalties() {
    state.pens.home.fill("none");
    state.pens.away.fill("none");
    renderPens();
  },

  // -- introspection --
  /** JSON-safe snapshot of everything. */
  getState() {
    return {
      teams: {
        home: { ...state.teams.home },
        away: { ...state.teams.away },
      },
      score: { ...state.score },
      clock: {
        remaining: state.clock.remaining,
        running: state.clock.running,
        half: state.clock.half,
      },
      extra: state.extra,
      penalties: {
        active: state.pens.active,
        home: [...state.pens.home],
        away: [...state.pens.away],
      },
      effectPlaying: goalPlaying,
    };
  },
};

window.api = api;

// --- Boot -------------------------------------------------------------------------
// Place the widget near the top-center of the screen on launch.
async function positionTopCenter() {
  const win = getCurrentWindow();
  const monitor = await currentMonitor();
  if (!monitor) return;

  const { size, position, scaleFactor } = monitor;
  const cardWidth = CARD_WIDTH * scaleFactor;
  const x = position.x + (size.width - cardWidth) / 2;
  const y = position.y + 24 * scaleFactor;
  await win.setPosition(new PhysicalPosition(Math.round(x), Math.round(y)));
}

// --- Window chrome: minimize/close + drag-to-resize --------------------------
let uiScale = 1;

function applyScale(s) {
  uiScale = s;
  const frame = document.querySelector(".frame");
  // Integer top + translateX(-50%), scaled from top-center (matches the CSS).
  frame.style.top = `${Math.round(FRAME_TOP * s)}px`;
  frame.style.transform = `translateX(-50%) scale(${s})`;
  getCurrentWindow().setSize(
    new LogicalSize(Math.round(CARD_WIDTH * s), Math.round(CARD_HEIGHT * s))
  );
}

function wireWindowChrome() {
  const win = getCurrentWindow();
  document.querySelector("#win-close").addEventListener("click", () =>
    win.close()
  );
  document.querySelector("#win-min").addEventListener("click", () =>
    win.minimize()
  );
  // Settings: no built-in panel in the open-source view — emit an event that a
  // host app (e.g. embedding rafters) can listen for to open its own settings.
  const settings = document.querySelector("#win-settings");
  if (settings)
    settings.addEventListener("click", () =>
      window.dispatchEvent(new CustomEvent("rafters:settings"))
    );

  const arc = document.querySelector(".resize-arc");
  let drag = null;
  arc.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    // screen coords: window-relative coords shift as the window resizes
    drag = { x: e.screenX, y: e.screenY, scale: uiScale };
    arc.classList.add("dragging");
    arc.setPointerCapture(e.pointerId);
  });
  arc.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const d = (e.screenX - drag.x + (e.screenY - drag.y)) / 2;
    const s = Math.min(2.2, Math.max(0.55, drag.scale + d / 280));
    applyScale(s);
  });
  const end = (e) => {
    if (!drag) return;
    drag = null;
    arc.classList.remove("dragging");
    arc.releasePointerCapture(e.pointerId);
  };
  arc.addEventListener("pointerup", end);
  arc.addEventListener("pointercancel", end);
}

window.addEventListener("DOMContentLoaded", () => {
  positionTopCenter();
  applyTeams();
  renderScore();
  renderExtra();
  renderClock();
  wireWindowChrome();
});
