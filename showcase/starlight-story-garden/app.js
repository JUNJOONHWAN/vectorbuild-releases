(function (global) {
  "use strict";

  var SESSION_KEY = "starlight-story-garden:v1:session";
  var SETTINGS_KEY = "starlight-story-garden:v1:settings";
  var MAX_STICKERS_PER_SCENE = 8;

  var catalog = {
    name: "Starlight Story Garden",
    nameKo: "별빛 이야기 정원",
    ages: "3-6",
    characters: [
      { id: "luna", nameKo: "루나", nameEn: "Luna", roleKo: "달토끼", roleEn: "Moon Bunny" },
      { id: "pip", nameKo: "핍", nameEn: "Pip", roleKo: "별새싹", roleEn: "Star Sprout" },
      { id: "nuri", nameKo: "누리", nameEn: "Nuri", roleKo: "구름여우", roleEn: "Cloud Fox" },
      { id: "momo", nameKo: "모모", nameEn: "Momo", roleKo: "이슬곰", roleEn: "Dew Bear" }
    ],
    palettes: [
      { id: "twilight-berry", nameKo: "석양베리", nameEn: "Twilight Berry", swatches: ["#4a2c6a", "#e8a0bf", "#f4e4c1"] },
      { id: "meadow-honey", nameKo: "초원꿀", nameEn: "Meadow Honey", swatches: ["#2d5a3d", "#f0c75e", "#f7efe0"] },
      { id: "ocean-moon", nameKo: "바다달", nameEn: "Ocean Moon", swatches: ["#1b3a5f", "#7ec8e3", "#e8f4f8"] },
      { id: "peach-dawn", nameKo: "복숭아새벽", nameEn: "Peach Dawn", swatches: ["#c46b4a", "#ffc9a8", "#fff5eb"] }
    ],
    settings: [
      { id: "moon-garden", nameKo: "달빛 정원", nameEn: "Moonlit Garden" },
      { id: "star-brook", nameKo: "별빛 시냇가", nameEn: "Starry Brook" },
      { id: "cloud-hill", nameKo: "구름 언덕", nameEn: "Cloud Hill" }
    ],
    stickers: [
      { id: "star", nameKo: "별", nameEn: "Star" },
      { id: "bloom", nameKo: "꽃", nameEn: "Bloom" },
      { id: "dew", nameKo: "이슬", nameEn: "Dew" },
      { id: "leaf", nameKo: "잎", nameEn: "Leaf" },
      { id: "moon", nameKo: "달", nameEn: "Moon" },
      { id: "firefly", nameKo: "반디", nameEn: "Glowbug" }
    ],
    shapes: [
      { id: "circle", nameKo: "동그라미", nameEn: "Circle" },
      { id: "star", nameKo: "별", nameEn: "Star" },
      { id: "heart", nameKo: "하트", nameEn: "Heart" }
    ],
    colors: [
      { id: "rose", nameKo: "장미빛", nameEn: "Rose", hex: "#e07a8a" },
      { id: "gold", nameKo: "꿀금", nameEn: "Honey", hex: "#e8b84a" },
      { id: "sky", nameKo: "하늘", nameEn: "Sky", hex: "#6cb6e0" },
      { id: "mint", nameKo: "민트", nameEn: "Mint", hex: "#6dcaa0" }
    ],
    choices: [
      { id: "water", nameKo: "물을 줘요", nameEn: "Give water", effectKo: "새싹이 목을 축여요", effectEn: "The sprout takes a sip" },
      { id: "song", nameKo: "노래를 불러요", nameEn: "Sing a song", effectKo: "새싹이 살랑거려요", effectEn: "The sprout sways" },
      { id: "moonlight", nameKo: "달빛을 담아요", nameEn: "Share moonlight", effectKo: "새싹이 반짝여요", effectEn: "The sprout glows" }
    ],
    actions: [
      { type: "SELECT_CHARACTER", fields: { characterId: "luna" } },
      { type: "SELECT_COLOR", fields: { paletteId: "twilight-berry" } },
      { type: "SELECT_SETTING", fields: { settingId: "moon-garden" } },
      { type: "PLACE_STICKER", fields: { stickerId: "star", x: 0.5, y: 0.4 } },
      { type: "COMPLETE_COLOR", fields: { colorId: "sky" } },
      { type: "COMPLETE_TRACING", fields: { shapeId: "circle" } },
      { type: "COMPLETE_SEQUENCE", fields: { order: ["1", "2", "3"] } },
      { type: "COMPLETE_COUNTING", fields: { count: 4 } },
      { type: "MAKE_CHOICE", fields: { choiceId: "water" } },
      { type: "ADVANCE_SCENE" },
      { type: "FINISH_STORY" },
      { type: "RESET" }
    ]
  };

  var ACTION_TYPES = {
    SELECT_CHARACTER: true,
    SELECT_COLOR: true,
    SELECT_PALETTE: true,
    SELECT_SETTING: true,
    PLACE_STICKER: true,
    COMPLETE_COLOR: true,
    COMPLETE_TRACING: true,
    COMPLETE_SEQUENCE: true,
    COMPLETE_COUNTING: true,
    MAKE_CHOICE: true,
    ADVANCE_SCENE: true,
    FINISH_STORY: true,
    RESET: true
  };

  function ids(list) {
    var map = {};
    for (var i = 0; i < list.length; i++) map[list[i].id] = list[i];
    return map;
  }

  var CHAR_BY = ids(catalog.characters);
  var PAL_BY = ids(catalog.palettes);
  var SET_BY = ids(catalog.settings);
  var STICK_BY = ids(catalog.stickers);
  var SHAPE_BY = ids(catalog.shapes);
  var COLOR_BY = ids(catalog.colors);
  var CHOICE_BY = ids(catalog.choices);

  function hashSeed(seed) {
    if (typeof seed === "number" && isFinite(seed)) {
      var n = Math.floor(seed);
      if (n < 0) n = Math.abs(n + 1);
      return (n >>> 0) || 1;
    }
    var str = String(seed == null ? 1 : seed);
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) || 1;
  }

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clampInt(value, min, max) {
    if (typeof value !== "number" || !isFinite(value)) return min;
    var n = Math.floor(value);
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  function isPlainObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function findById(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function createSession(seed) {
    var numeric = hashSeed(seed === undefined ? 1 : seed);
    var rng = mulberry32(numeric);
    var color = catalog.colors[Math.floor(rng() * catalog.colors.length)];
    var shape = catalog.shapes[Math.floor(rng() * catalog.shapes.length)];
    var countTarget = 3 + Math.floor(rng() * 3);
    return finalize({
      version: 1,
      seed: numeric,
      step: 0,
      characterId: null,
      paletteId: null,
      settingId: null,
      sceneIndex: 0,
      phase: "setup",
      stickers: [],
      nextStickerUid: 1,
      colorChallengeId: color.id,
      colorMatched: false,
      targetShapeId: shape.id,
      tracingComplete: false,
      sequenceComplete: false,
      countTarget: countTarget,
      countValue: 0,
      countingComplete: false,
      causeChoice: null,
      learning: { colors: false, shapes: false, counting: false },
      scenesComplete: [false, false, false],
      stars: 0,
      progress: 0,
      activityCounts: { stickers: 0, traces: 0, counts: 0, choices: 0 },
      storyComplete: false
    });
  }

  function isValidState(state) {
    if (!isPlainObject(state)) return false;
    if (state.version !== 1) return false;
    if (typeof state.seed !== "number" || !isFinite(state.seed)) return false;
    if (!isPlainObject(state.learning) || !isPlainObject(state.activityCounts)) return false;
    if (!Array.isArray(state.stickers) || !Array.isArray(state.scenesComplete)) return false;
    if (state.scenesComplete.length !== 3) return false;
    if (!COLOR_BY[state.colorChallengeId] || !SHAPE_BY[state.targetShapeId]) return false;
    return true;
  }

  function finalize(s) {
    var sceneStickers = 0;
    for (var i = 0; i < s.stickers.length; i++) {
      if (s.stickers[i].sceneIndex === 0) sceneStickers += 1;
    }
    s.colorMatched = !!s.colorMatched;
    s.tracingComplete = !!s.tracingComplete;
    s.sequenceComplete = !!s.sequenceComplete;
    s.countingComplete = !!s.countingComplete;
    s.storyComplete = !!s.storyComplete;

    s.learning.colors = s.colorMatched;
    s.learning.shapes = s.tracingComplete;
    s.learning.counting = s.countingComplete;

    s.scenesComplete = [
      !!(s.colorMatched && sceneStickers > 0),
      !!(s.tracingComplete && s.sequenceComplete),
      !!(s.countingComplete && s.causeChoice)
    ];

    s.activityCounts.stickers = clampInt(s.stickers.length, 0, 99);
    s.activityCounts.traces = s.tracingComplete ? 1 : 0;
    s.activityCounts.counts = s.countingComplete ? 1 : 0;
    s.activityCounts.choices = s.causeChoice ? 1 : 0;

    var learnStars = (s.learning.colors ? 1 : 0) + (s.learning.shapes ? 1 : 0) + (s.learning.counting ? 1 : 0);
    var sceneStars = (s.scenesComplete[0] ? 1 : 0) + (s.scenesComplete[1] ? 1 : 0) + (s.scenesComplete[2] ? 1 : 0);
    s.stars = clampInt(learnStars + sceneStars, 0, 6);

    var marks = 0;
    if (s.characterId) marks += 1;
    if (s.paletteId) marks += 1;
    if (s.settingId) marks += 1;
    if (s.learning.colors) marks += 1;
    if (s.learning.shapes) marks += 1;
    if (s.learning.counting) marks += 1;
    if (s.scenesComplete[0]) marks += 1;
    if (s.scenesComplete[1]) marks += 1;
    if (s.scenesComplete[2]) marks += 1;
    if (s.storyComplete) marks += 1;
    s.progress = clampInt(Math.round((100 * marks) / 10), 0, 100);

    s.sceneIndex = clampInt(s.sceneIndex, 0, 2);
    s.step = clampInt(s.step, 0, 1000000000);
    s.countValue = clampInt(s.countValue, 0, 5);
    s.countTarget = clampInt(s.countTarget, 3, 5);
    s.nextStickerUid = clampInt(s.nextStickerUid, 1, 1000000);

    if (s.characterId && s.paletteId && s.settingId && s.phase === "setup") s.phase = "play";
    if (s.storyComplete) s.phase = "done";
    return s;
  }

  function apply(state, action) {
    if (!isValidState(state) || !isPlainObject(action) || typeof action.type !== "string") return state;
    var type = action.type;
    if (!ACTION_TYPES[type]) return state;
    if (type === "RESET") {
      return createSession(state.seed);
    }
    if (state.storyComplete) return state;

    var next = clone(state);
    next.step += 1;

    if (type === "SELECT_CHARACTER") {
      if (!CHAR_BY[action.characterId]) return state;
      next.characterId = action.characterId;
      return finalize(next);
    }

    if (type === "SELECT_COLOR" || type === "SELECT_PALETTE") {
      var paletteId = action.paletteId || action.colorId;
      if (!PAL_BY[paletteId]) return state;
      next.paletteId = paletteId;
      return finalize(next);
    }

    if (type === "SELECT_SETTING") {
      if (!SET_BY[action.settingId]) return state;
      next.settingId = action.settingId;
      return finalize(next);
    }

    if (next.phase !== "play" && next.phase !== "setup") return state;

    if (type === "PLACE_STICKER") {
      if (next.phase !== "play") return state;
      if (!STICK_BY[action.stickerId]) return state;
      if (typeof action.x !== "number" || typeof action.y !== "number") return state;
      if (!isFinite(action.x) || !isFinite(action.y)) return state;
      if (action.x < 0 || action.x > 1 || action.y < 0 || action.y > 1) return state;
      var onScene = 0;
      for (var p = 0; p < next.stickers.length; p++) {
        if (next.stickers[p].sceneIndex === next.sceneIndex) onScene += 1;
      }
      if (onScene >= MAX_STICKERS_PER_SCENE) return state;
      next.stickers.push({
        uid: next.nextStickerUid,
        stickerId: action.stickerId,
        x: action.x,
        y: action.y,
        sceneIndex: next.sceneIndex
      });
      next.nextStickerUid += 1;
      return finalize(next);
    }

    if (type === "COMPLETE_COLOR") {
      if (next.sceneIndex !== 0 || next.phase !== "play") return state;
      if (!COLOR_BY[action.colorId]) return state;
      if (action.colorId === next.colorChallengeId) next.colorMatched = true;
      return finalize(next);
    }

    if (type === "COMPLETE_TRACING") {
      if (next.sceneIndex !== 1 || next.phase !== "play") return state;
      if (!SHAPE_BY[action.shapeId]) return state;
      if (action.shapeId === next.targetShapeId) next.tracingComplete = true;
      return finalize(next);
    }

    if (type === "COMPLETE_SEQUENCE") {
      if (next.sceneIndex !== 1 || next.phase !== "play") return state;
      if (!Array.isArray(action.order) || action.order.length !== 3) return state;
      var wanted = ["1", "2", "3"];
      for (var q = 0; q < 3; q++) {
        if (String(action.order[q]) !== wanted[q]) return finalize(next);
      }
      next.sequenceComplete = true;
      return finalize(next);
    }

    if (type === "COMPLETE_COUNTING") {
      if (next.sceneIndex !== 2 || next.phase !== "play") return state;
      if (typeof action.count !== "number" || !isFinite(action.count)) return state;
      var count = Math.floor(action.count);
      if (count < 1 || count > 5) return state;
      next.countValue = count;
      if (count === next.countTarget) next.countingComplete = true;
      return finalize(next);
    }

    if (type === "MAKE_CHOICE") {
      if (next.sceneIndex !== 2 || next.phase !== "play") return state;
      if (!CHOICE_BY[action.choiceId]) return state;
      next.causeChoice = action.choiceId;
      return finalize(next);
    }

    if (type === "ADVANCE_SCENE") {
      next = finalize(next);
      if (!next.scenesComplete[next.sceneIndex]) return state;
      if (next.sceneIndex >= 2) return state;
      next.sceneIndex += 1;
      return finalize(next);
    }

    if (type === "FINISH_STORY") {
      next = finalize(next);
      if (next.sceneIndex !== 2) return state;
      if (!next.scenesComplete[0] || !next.scenesComplete[1] || !next.scenesComplete[2]) return state;
      if (!next.learning.colors || !next.learning.shapes || !next.learning.counting) return state;
      next.storyComplete = true;
      return finalize(next);
    }

    return state;
  }

  var StoryGarden = {
    createSession: createSession,
    apply: apply,
    catalog: catalog
  };
  global.StoryGarden = StoryGarden;
  if (typeof module !== "undefined" && module.exports) module.exports = StoryGarden;

  if (typeof document === "undefined") return;

  var state = createSession(1);
  var settings = { muted: false, reducedMotion: false, locale: "ko" };
  var ui = {
    screen: "welcome",
    pickedSticker: null,
    ghost: { x: 0.5, y: 0.5 },
    seq: [],
    pickedSeeds: 0,
    lastCue: { ko: "별빛 이야기 정원에 온 걸 환영해요.", en: "Welcome to Starlight Story Garden." },
    parentOpen: false,
    parentGate: false,
    resetAsk: false,
    holdTimer: 0,
    setupStep: null
  };
  var audioCtx = null;
  var skyRaf = 0;
  var fireflies = [];
  var tracePts = [];
  var tracing = false;

  var el = {
    app: document.getElementById("app"),
    view: document.getElementById("view"),
    live: document.getElementById("live"),
    hint: document.getElementById("hint"),
    dock: document.getElementById("dock-actions"),
    progress: document.getElementById("progress"),
    parent: document.getElementById("parent-root"),
    burst: document.getElementById("burst"),
    sky: document.getElementById("sky"),
    mute: document.getElementById("btn-mute"),
    muteIcon: document.getElementById("mute-icon"),
    muteLabel: document.getElementById("mute-label"),
    motion: document.getElementById("btn-motion"),
    motionLabel: document.getElementById("motion-label"),
    replay: document.getElementById("btn-replay"),
    parentBtn: document.getElementById("btn-parent"),
    printBody: document.getElementById("print-body"),
    printCard: document.getElementById("print-card")
  };

  function prefersReduce() {
    return settings.reducedMotion || (global.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function byLocale(ko, en) {
    return settings.locale === "en" ? en : ko;
  }

  function objectParticle(word) {
    var last = word.charCodeAt(word.length - 1);
    if (last < 0xac00 || last > 0xd7a3) return word + "를";
    var jong = (last - 0xac00) % 28;
    if (jong === 0 || jong === 8) return word + "를";
    return word + "을";
  }

  function pair(ko, en) {
    if (settings.locale === "en") {
      return '<span class="card-name">' + escapeHtml(en) + '</span><span class="tiny-en">' + escapeHtml(ko) + "</span>";
    }
    return '<span class="card-name">' + escapeHtml(ko) + '</span><span class="tiny-en">' + escapeHtml(en) + "</span>";
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function announce(ko, en) {
    ui.lastCue = { ko: ko, en: en };
    el.live.textContent = byLocale(ko, en);
    speak(ko, en);
  }

  function speak(ko, en) {
    if (settings.muted || !global.speechSynthesis) return;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(byLocale(ko, en));
      u.lang = settings.locale === "en" ? "en-US" : "ko-KR";
      u.rate = 0.92;
      u.pitch = 1.05;
      speechSynthesis.speak(u);
    } catch (err) {}
  }

  function unlockAudio() {
    if (audioCtx) {
      if (audioCtx.state === "suspended") audioCtx.resume();
      return;
    }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();
  }

  function chime(kind) {
    if (settings.muted || !audioCtx) return;
    var now = audioCtx.currentTime;
    var notes = kind === "ok" ? [523.25, 659.25, 783.99] : kind === "done" ? [392, 523.25, 659.25, 784] : [349.23];
    for (var i = 0; i < notes.length; i++) {
      var o = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      o.type = "sine";
      o.frequency.value = notes[i];
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.06, now + 0.02 + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28 + i * 0.08);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start(now + i * 0.08);
      o.stop(now + 0.32 + i * 0.08);
    }
  }

  function persist() {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(state));
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (err) {}
  }

  function loadPersisted() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (isValidState(parsed)) state = finalize(clone(parsed));
      }
      var setRaw = localStorage.getItem(SETTINGS_KEY);
      if (setRaw) {
        var s = JSON.parse(setRaw);
        if (isPlainObject(s)) {
          settings.muted = !!s.muted;
          settings.reducedMotion = !!s.reducedMotion;
          settings.locale = s.locale === "en" ? "en" : "ko";
        }
      }
    } catch (err) {
      state = createSession(1);
    }
  }

  function dispatch(action) {
    var prev = state;
    var next = apply(state, action);
    if (next === prev) return false;
    state = next;
    persist();
    return true;
  }

  function hasProgress(s) {
    return !!(s.characterId || s.paletteId || s.settingId || s.stickers.length || s.storyComplete || s.step > 0);
  }

  function characterSvg(id) {
    if (id === "pip") {
      return '<svg viewBox="0 0 80 96" width="80" height="96" aria-hidden="true"><ellipse cx="40" cy="86" rx="18" ry="5" fill="rgba(0,0,0,.18)"/><path d="M40 18c14 8 18 28 16 44-2 14-32 14-34 0-2-16 4-36 18-44z" fill="#7dcb7a"/><circle cx="40" cy="14" r="8" fill="#f3d48a"/><path d="M28 8l6 10H22z" fill="#4f8a62"/><path d="M52 8l6 10H46z" fill="#4f8a62"/><circle cx="34" cy="48" r="2.2" fill="#2a2438"/><circle cx="46" cy="48" r="2.2" fill="#2a2438"/><path d="M36 56c3 3 7 3 10 0" fill="none" stroke="#2a2438" stroke-width="1.6" stroke-linecap="round"/></svg>';
    }
    if (id === "nuri") {
      return '<svg viewBox="0 0 80 96" width="80" height="96" aria-hidden="true"><ellipse cx="40" cy="86" rx="20" ry="5" fill="rgba(0,0,0,.18)"/><ellipse cx="40" cy="54" rx="26" ry="22" fill="#f3efe8"/><path d="M18 44c-8-10-4-22 8-18" fill="#e8f4f8"/><path d="M62 44c8-10 4-22-8-18" fill="#e8f4f8"/><path d="M58 70c14 2 20-10 16-20" fill="#e8f4f8"/><circle cx="32" cy="52" r="2.2" fill="#2a2438"/><circle cx="46" cy="52" r="2.2" fill="#2a2438"/><path d="M36 60c4 3 8 3 12 0" fill="none" stroke="#2a2438" stroke-width="1.6" stroke-linecap="round"/><circle cx="54" cy="58" r="3" fill="#f4b8c5"/></svg>';
    }
    if (id === "momo") {
      return '<svg viewBox="0 0 80 96" width="80" height="96" aria-hidden="true"><ellipse cx="40" cy="86" rx="20" ry="5" fill="rgba(0,0,0,.18)"/><circle cx="40" cy="54" r="24" fill="#d8b48a"/><circle cx="22" cy="34" r="9" fill="#6dcaa0"/><circle cx="58" cy="34" r="9" fill="#6dcaa0"/><circle cx="33" cy="52" r="2.4" fill="#2a2438"/><circle cx="47" cy="52" r="2.4" fill="#2a2438"/><ellipse cx="40" cy="60" rx="4" ry="3" fill="#7ec8e3"/><path d="M34 66c4 3 8 3 12 0" fill="none" stroke="#2a2438" stroke-width="1.6" stroke-linecap="round"/></svg>';
    }
    return '<svg viewBox="0 0 80 96" width="80" height="96" aria-hidden="true"><ellipse cx="40" cy="86" rx="18" ry="5" fill="rgba(0,0,0,.18)"/><ellipse cx="40" cy="56" rx="22" ry="24" fill="#f7efe0"/><path d="M24 20c-2-16 10-18 16-6" fill="#f7efe0" stroke="#e8d2a8" stroke-width="2"/><path d="M56 20c2-16-10-18-16-6" fill="#f7efe0" stroke="#e8d2a8" stroke-width="2"/><circle cx="40" cy="18" r="5" fill="#f3d48a"/><circle cx="32" cy="54" r="2.2" fill="#2a2438"/><circle cx="48" cy="54" r="2.2" fill="#2a2438"/><path d="M36 62c3 3 7 3 10 0" fill="none" stroke="#2a2438" stroke-width="1.6" stroke-linecap="round"/></svg>';
  }

  function stickerSvg(id) {
    if (id === "bloom") return '<svg viewBox="0 0 48 48" width="40" height="40"><circle cx="24" cy="24" r="8" fill="#f3d48a"/><circle cx="24" cy="10" r="7" fill="#f4b8c5"/><circle cx="24" cy="38" r="7" fill="#f4b8c5"/><circle cx="10" cy="24" r="7" fill="#f4b8c5"/><circle cx="38" cy="24" r="7" fill="#f4b8c5"/></svg>';
    if (id === "dew") return '<svg viewBox="0 0 48 48" width="40" height="40"><path d="M24 8c10 14 14 20 14 26a14 14 0 1 1-28 0c0-6 4-12 14-26z" fill="#8ec8ea"/></svg>';
    if (id === "leaf") return '<svg viewBox="0 0 48 48" width="40" height="40"><path d="M10 30c16-22 30-16 28 4-10 10-24 8-28-4z" fill="#6dcaa0"/><path d="M14 30c10-2 16-8 20-16" stroke="#2d5a3d" fill="none" stroke-width="2"/></svg>';
    if (id === "moon") return '<svg viewBox="0 0 48 48" width="40" height="40"><path d="M28 8a16 16 0 1 0 12 26A14 14 0 1 1 28 8z" fill="#f3d48a"/></svg>';
    if (id === "firefly") return '<svg viewBox="0 0 48 48" width="40" height="40"><ellipse cx="24" cy="26" rx="7" ry="10" fill="#9ee0c5"/><circle cx="24" cy="16" r="5" fill="#f3d48a"/><path d="M14 20c-6 0-8 8-4 10m24-10c6 0 8 8 4 10" stroke="#cdeccd" fill="none" stroke-width="2"/></svg>';
    return '<svg viewBox="0 0 48 48" width="40" height="40"><path fill="#f3d48a" d="M24 4l5 14h15l-12 9 5 15-13-9-13 9 5-15-12-9h15z"/></svg>';
  }

  function currentScreen() {
    if (ui.screen === "welcome") return "welcome";
    if (state.storyComplete) return "finale";
    if (ui.setupStep === "character" || ui.setupStep === "palette" || ui.setupStep === "setting") {
      return ui.setupStep;
    }
    if (!state.characterId) return "character";
    if (!state.paletteId) return "palette";
    if (!state.settingId) return "setting";
    if (state.sceneIndex === 0) return "scene0";
    if (state.sceneIndex === 1) return "scene1";
    return "scene2";
  }

  function applyChrome() {
    el.app.dataset.palette = state.paletteId || "twilight-berry";
    el.app.dataset.setting = state.settingId || "moon-garden";
    document.documentElement.dataset.motion = prefersReduce() ? "reduce" : "full";
    el.mute.setAttribute("aria-pressed", settings.muted ? "true" : "false");
    el.muteIcon.textContent = settings.muted ? "×" : "♪";
    el.muteLabel.textContent = settings.muted ? byLocale("꺼짐", "Off") : byLocale("소리", "Sound");
    el.mute.setAttribute("aria-label", settings.muted ? byLocale("소리 켜기", "Unmute") : byLocale("소리 끄기", "Mute"));
    el.motion.setAttribute("aria-pressed", settings.reducedMotion ? "true" : "false");
    el.motionLabel.textContent = settings.reducedMotion ? byLocale("차분", "Calm") : byLocale("움직임", "Motion");
    renderProgress();
  }

  function renderProgress() {
    var steps = ["pick", "s0", "s1", "s2"];
    var now = 0;
    if (state.storyComplete) now = 4;
    else if (!state.characterId || !state.paletteId || !state.settingId) now = 0;
    else now = state.sceneIndex + 1;
    var html = "";
    for (var i = 0; i < steps.length; i++) {
      var cls = i < now ? "is-done" : i === now ? "is-now" : "";
      html += "<li class=\"" + cls + "\"><span></span></li>";
    }
    el.progress.innerHTML = html;
  }

  function render() {
    applyChrome();
    var screen = currentScreen();
    if (screen === "welcome") renderWelcome();
    else if (screen === "character") renderCharacters();
    else if (screen === "palette") renderPalettes();
    else if (screen === "setting") renderSettings();
    else if (screen === "scene0") renderScene0();
    else if (screen === "scene1") renderScene1();
    else if (screen === "finale") renderFinale();
    else renderScene2();
    fillPrintCard();
    if (ui.parentOpen) renderParent();
  }

  function setDock(buttons) {
    el.dock.innerHTML = "";
    for (var i = 0; i < buttons.length; i++) {
      var spec = buttons[i];
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = spec.primary ? "primary" : "ghost";
      btn.textContent = spec.label;
      btn.disabled = !!spec.disabled;
      if (spec.aria) btn.setAttribute("aria-label", spec.aria);
      btn.addEventListener("click", spec.onClick);
      el.dock.appendChild(btn);
    }
  }

  function titleBlock(ko, en) {
    if (settings.locale === "en") {
      return '<h1 class="view-title" id="view-title">' + escapeHtml(en) + '</h1><p class="view-en">' + escapeHtml(ko) + "</p>";
    }
    return '<h1 class="view-title" id="view-title">' + escapeHtml(ko) + '</h1><p class="view-en">' + escapeHtml(en) + "</p>";
  }

  function renderWelcome() {
    var resume = hasProgress(state) && !state.storyComplete;
    var done = state.storyComplete;
    el.view.innerHTML =
      titleBlock("별빛 이야기 정원", "Starlight Story Garden") +
      '<div class="hero"><div class="hero-moon" aria-hidden="true">' + characterSvg("luna") + "</div></div>" +
      '<p class="welcome-copy">' + pair("친구와 빛깔과 장소를 골라 세 장면 이야기를 만들어요.", "Pick a friend, colors, and a place. Then make a three-scene story.") + "</p>";
    el.hint.textContent = byLocale("크게 눌러 시작해요", "Tap a big button to begin");
    var buttons = [
      {
        primary: true,
        label: done ? byLocale("이야기 다시 보기", "See the story") : resume ? byLocale("이어하기", "Resume") : byLocale("들어가기", "Enter"),
        onClick: function () {
          ui.screen = done ? "finale" : null;
          ui.setupStep = done ? null : (!state.characterId ? "character" : !state.paletteId ? "palette" : !state.settingId ? "setting" : null);
          if (!resume && !done) {
            state = createSession(freshSeed());
            ui.setupStep = "character";
            persist();
          }
          announce("우리 이야기를 시작해요.", "Let’s start our story.");
          chime("ok");
          render();
        }
      }
    ];
    if (resume || done) {
      buttons.push({
        label: byLocale("새 이야기", "New story"),
        onClick: function () {
          ui.resetAsk = true;
          renderWelcome();
          el.hint.textContent = byLocale("새 이야기를 시작할까요?", "Start a brand new story?");
          setDock([
            {
              primary: true,
              label: byLocale("네, 새로 시작", "Yes, start new"),
              onClick: function () {
                state = createSession(freshSeed());
                ui.screen = null;
                ui.setupStep = "character";
                ui.resetAsk = false;
                persist();
                announce("새 정원이 열렸어요.", "A new garden opened.");
                render();
              }
            },
            {
              label: byLocale("아니요", "No"),
              onClick: function () {
                ui.resetAsk = false;
                render();
              }
            }
          ]);
        }
      });
    }
    setDock(buttons);
  }

  function freshSeed() {
    var n = 1;
    if (global.crypto && crypto.getRandomValues) {
      var buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      n = buf[0] || Date.now();
    } else {
      n = Date.now() % 2147483646;
    }
    return n;
  }

  function renderCharacters() {
    var html = titleBlock("친구를 골라요", "Choose a friend") + '<div class="grid-2">';
    for (var i = 0; i < catalog.characters.length; i++) {
      var c = catalog.characters[i];
      var sel = state.characterId === c.id ? " is-selected" : "";
      html +=
        '<button type="button" class="card' + sel + '" data-id="' + c.id + '" aria-pressed="' + (state.characterId === c.id) + '" aria-label="' + escapeHtml(c.nameKo + " " + c.roleKo + " " + c.nameEn) + '">' +
        characterSvg(c.id) +
        pair(c.nameKo + " · " + c.roleKo, c.nameEn + " · " + c.roleEn) +
        "</button>";
    }
    html += "</div>";
    el.view.innerHTML = html;
    el.view.querySelectorAll("[data-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (dispatch({ type: "SELECT_CHARACTER", characterId: btn.getAttribute("data-id") })) {
          var c = CHAR_BY[state.characterId];
          ui.setupStep = "palette";
          announce(c.nameKo + "와 함께해요.", "Let’s go with " + c.nameEn + ".");
          chime("ok");
          sparkle();
          render();
        }
      });
    });
    el.hint.textContent = byLocale("마음에 드는 친구를 눌러요", "Tap the friend you like");
    setDock([{
      primary: true,
      label: byLocale("다음", "Next"),
      disabled: !state.characterId,
      onClick: function () {
        ui.setupStep = "palette";
        render();
      }
    }]);
  }

  function renderPalettes() {
    var html = titleBlock("오늘의 빛깔", "Today’s colors") + '<div class="grid-2">';
    for (var i = 0; i < catalog.palettes.length; i++) {
      var p = catalog.palettes[i];
      var sel = state.paletteId === p.id ? " is-selected" : "";
      html +=
        '<button type="button" class="card' + sel + '" data-id="' + p.id + '" aria-pressed="' + (state.paletteId === p.id) + '" aria-label="' + escapeHtml(p.nameKo + " " + p.nameEn) + '">' +
        '<div class="palette-strip" aria-hidden="true">' +
        '<i class="swatch" style="background:' + p.swatches[0] + '"></i>' +
        '<i class="swatch" style="background:' + p.swatches[1] + '"></i>' +
        '<i class="swatch" style="background:' + p.swatches[2] + '"></i></div>' +
        pair(p.nameKo, p.nameEn) +
        "</button>";
    }
    html += "</div>";
    el.view.innerHTML = html;
    el.view.querySelectorAll("[data-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (dispatch({ type: "SELECT_COLOR", paletteId: btn.getAttribute("data-id") })) {
          var p = PAL_BY[state.paletteId];
          ui.setupStep = "setting";
          announce(p.nameKo + " 빛깔이에요.", p.nameEn + " colors.");
          chime("ok");
          render();
        }
      });
    });
    el.hint.textContent = byLocale("정원에 물들 빛깔을 골라요", "Pick the garden colors");
    setDock([
      {
        label: byLocale("뒤로", "Back"),
        onClick: function () {
          ui.setupStep = "character";
          render();
        }
      },
      {
        primary: true,
        label: byLocale("다음", "Next"),
        disabled: !state.paletteId,
        onClick: function () {
          ui.setupStep = "setting";
          render();
        }
      }
    ]);
  }

  function renderSettings() {
    var html = titleBlock("어디서 놀까요?", "Where shall we play?") + '<div class="grid-2" style="grid-template-columns:1fr">';
    for (var i = 0; i < catalog.settings.length; i++) {
      var s = catalog.settings[i];
      var sel = state.settingId === s.id ? " is-selected" : "";
      html +=
        '<button type="button" class="card' + sel + '" data-id="' + s.id + '" aria-pressed="' + (state.settingId === s.id) + '" aria-label="' + escapeHtml(s.nameKo + " " + s.nameEn) + '">' +
        pair(s.nameKo, s.nameEn) +
        "</button>";
    }
    html += "</div>";
    el.view.innerHTML = html;
    el.view.querySelectorAll("[data-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (dispatch({ type: "SELECT_SETTING", settingId: btn.getAttribute("data-id") })) {
          var s = SET_BY[state.settingId];
          ui.setupStep = null;
          announce(s.nameKo + "에 도착했어요.", "We arrived at " + s.nameEn + ".");
          chime("ok");
          sparkle();
          render();
        }
      });
    });
    el.hint.textContent = byLocale("이야기가 펼쳐질 장소를 눌러요", "Tap a friendly place");
    setDock([
      {
        label: byLocale("뒤로", "Back"),
        onClick: function () {
          ui.setupStep = "palette";
          render();
        }
      },
      {
        primary: true,
        label: byLocale("정원으로", "To the garden"),
        disabled: !state.settingId,
        onClick: function () {
          ui.setupStep = null;
          render();
        }
      }
    ]);
  }

  function stageMarkup() {
    var html = '<div class="story-stage" id="story-stage" data-setting="' + escapeHtml(state.settingId || "moon-garden") + '" tabindex="0" aria-label="' + escapeHtml(byLocale("이야기 무대, 스티커를 놓아요", "Story stage, drop stickers here")) + '">';
    html += '<div class="buddy" id="buddy">' + characterSvg(state.characterId || "luna") + "</div>";
    for (var i = 0; i < state.stickers.length; i++) {
      var st = state.stickers[i];
      if (st.sceneIndex !== state.sceneIndex) continue;
      html += '<div class="placed-sticker" style="left:' + (st.x * 100) + "%;top:" + (st.y * 100) + '%">' + stickerSvg(st.stickerId) + "</div>";
    }
    html += "</div>";
    return html;
  }

  function stickerTray() {
    var html = '<div class="sticker-tray" role="listbox" aria-label="' + escapeHtml(byLocale("스티커", "Stickers")) + '">';
    for (var i = 0; i < catalog.stickers.length; i++) {
      var s = catalog.stickers[i];
      var sel = ui.pickedSticker === s.id ? " is-selected" : "";
      html +=
        '<button type="button" class="sticker-btn' + sel + '" data-sticker="' + s.id + '" aria-label="' + escapeHtml(s.nameKo + " " + s.nameEn) + '">' +
        stickerSvg(s.id) +
        "</button>";
    }
    return html + "</div>";
  }

  function bindStickers() {
    el.view.querySelectorAll("[data-sticker]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.pickedSticker = btn.getAttribute("data-sticker");
        announce(STICK_BY[ui.pickedSticker].nameKo + "를 골랐어요. 무대에 놓아요.", "Picked " + STICK_BY[ui.pickedSticker].nameEn + ". Place it on the stage.");
        render();
      });
      btn.addEventListener("pointerdown", function (ev) {
        ui.pickedSticker = btn.getAttribute("data-sticker");
        btn.setPointerCapture(ev.pointerId);
      });
      btn.addEventListener("pointerup", function (ev) {
        var stage = document.getElementById("story-stage");
        if (!stage) return;
        var r = stage.getBoundingClientRect();
        if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) {
          placeAt((ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height);
        }
      });
    });
    var stage = document.getElementById("story-stage");
    if (!stage) return;
    stage.addEventListener("click", function (ev) {
      if (!ui.pickedSticker) return;
      var r = stage.getBoundingClientRect();
      placeAt((ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height);
    });
    stage.addEventListener("keydown", function (ev) {
      if (!ui.pickedSticker) return;
      var step = 0.08;
      if (ev.key === "ArrowLeft") { ui.ghost.x = Math.max(0.08, ui.ghost.x - step); ev.preventDefault(); }
      if (ev.key === "ArrowRight") { ui.ghost.x = Math.min(0.92, ui.ghost.x + step); ev.preventDefault(); }
      if (ev.key === "ArrowUp") { ui.ghost.y = Math.max(0.08, ui.ghost.y - step); ev.preventDefault(); }
      if (ev.key === "ArrowDown") { ui.ghost.y = Math.min(0.92, ui.ghost.y + step); ev.preventDefault(); }
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        placeAt(ui.ghost.x, ui.ghost.y);
      }
    });
  }

  function placeAt(x, y) {
    if (!ui.pickedSticker) return;
    var nx = Math.min(0.92, Math.max(0.08, x));
    var ny = Math.min(0.92, Math.max(0.08, y));
    if (dispatch({ type: "PLACE_STICKER", stickerId: ui.pickedSticker, x: nx, y: ny })) {
      chime("ok");
      hopBuddy();
      render();
    } else {
      el.hint.textContent = byLocale("이 장면에는 스티커가 가득해요", "This scene is full of stickers");
    }
  }

  function hopBuddy() {
    var buddy = document.getElementById("buddy");
    if (!buddy || prefersReduce()) return;
    buddy.classList.remove("is-react");
    void buddy.offsetWidth;
    buddy.classList.add("is-react");
  }

  function renderScene0() {
    var ask = COLOR_BY[state.colorChallengeId];
    var html = titleBlock("색 정원", "Color Garden") + stageMarkup() + stickerTray();
    html += "<p class=\"hint\">" + pair(objectParticle(ask.nameKo) + " 찾아요", "Find " + ask.nameEn) + "</p>";
    html += '<div class="learn-row">';
    for (var i = 0; i < catalog.colors.length; i++) {
      var c = catalog.colors[i];
      var sel = state.colorMatched && c.id === ask.id ? " is-selected" : "";
      html +=
        '<button type="button" class="orb' + sel + '" data-color="' + c.id + '" aria-label="' + escapeHtml(c.nameKo + " " + c.nameEn) + '">' +
        '<span class="orb-swatch" style="background:' + c.hex + '"></span>' +
        pair(c.nameKo, c.nameEn) +
        "</button>";
    }
    html += "</div>";
    el.view.innerHTML = html;
    bindStickers();
    el.view.querySelectorAll("[data-color]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-color");
        var ok = dispatch({ type: "COMPLETE_COLOR", colorId: id });
        if (ok && state.colorMatched) {
          announce("맞아요, " + ask.nameKo + "이에요.", "Yes, that is " + ask.nameEn + ".");
          chime("ok");
          sparkle();
        } else {
          announce("다른 빛깔을 찾아봐요.", "Try another color.");
          chime("no");
        }
        render();
      });
    });
    el.hint.textContent = state.scenesComplete[0]
      ? byLocale("잘했어요. 다음 길로 갈 수 있어요", "Nice. We can take the next path")
      : byLocale("스티커를 붙이고 빛깔을 찾아요", "Place a sticker and find the color");
    setDock([{
      primary: true,
      label: byLocale("다음 장면", "Next scene"),
      disabled: !state.scenesComplete[0],
      onClick: function () {
        if (dispatch({ type: "ADVANCE_SCENE" })) {
          ui.pickedSticker = null;
          announce("모양 길로 가요.", "On to the shape path.");
          chime("done");
          render();
        }
      }
    }]);
  }

  function renderScene1() {
    var shape = SHAPE_BY[state.targetShapeId];
    var html = titleBlock("모양 길", "Shape Path");
    html += '<div class="trace-wrap"><canvas id="trace-canvas" width="360" height="240" aria-label="' + escapeHtml(byLocale(shape.nameKo + "를 따라 그려요", "Trace the " + shape.nameEn)) + '"></canvas></div>';
    html += "<p>" + pair(shape.nameKo + "를 따라 그려요", "Trace the " + shape.nameEn) + "</p>";
    html += '<div class="seq-row" role="group" aria-label="' + escapeHtml(byLocale("순서 돌", "Sequence stones")) + '">';
    for (var n = 1; n <= 3; n++) {
      var on = ui.seq.indexOf(String(n)) !== -1 || state.sequenceComplete ? " is-on" : "";
      html += '<button type="button" class="seq-stone' + on + '" data-seq="' + n + '">' + n + "</button>";
    }
    html += "</div>";
    el.view.innerHTML = html;
    setupTraceCanvas();
    el.view.querySelectorAll("[data-seq]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (state.sequenceComplete) return;
        var v = btn.getAttribute("data-seq");
        var expect = String(ui.seq.length + 1);
        if (v === expect) {
          ui.seq.push(v);
          btn.classList.add("is-on");
          if (ui.seq.length === 3) {
            dispatch({ type: "COMPLETE_SEQUENCE", order: ui.seq.slice() });
            announce("1, 2, 3! 순서가 맞아요.", "1, 2, 3! That is the order.");
            chime("ok");
            sparkle();
            render();
          }
        } else {
          ui.seq = [];
          el.view.querySelectorAll("[data-seq]").forEach(function (stone) {
            stone.classList.remove("is-on");
          });
          announce("처음부터 다시, 하나부터요.", "Let’s start again from one.");
          chime("no");
        }
      });
    });
    el.hint.textContent = state.scenesComplete[1]
      ? byLocale("길이 열렸어요", "The path is open")
      : byLocale("모양을 그리고 1-2-3 돌을 눌러요", "Trace the shape and tap 1-2-3");
    setDock([
      {
        label: byLocale("따라 그렸어요", "I traced it"),
        aria: byLocale("모양 따라 그리기 완료", "Complete tracing"),
        onClick: function () {
          if (dispatch({ type: "COMPLETE_TRACING", shapeId: state.targetShapeId })) {
            announce(shape.nameKo + "를 그렸어요.", "You traced the " + shape.nameEn + ".");
            chime("ok");
            render();
          }
        }
      },
      {
        primary: true,
        label: byLocale("다음 장면", "Next scene"),
        disabled: !state.scenesComplete[1],
        onClick: function () {
          if (dispatch({ type: "ADVANCE_SCENE" })) {
            ui.pickedSeeds = 0;
            announce("별 씨앗을 세어 봐요.", "Let’s count star seeds.");
            chime("done");
            render();
          }
        }
      }
    ]);
  }

  function setupTraceCanvas() {
    var canvas = document.getElementById("trace-canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var w = canvas.width;
    var h = canvas.height;
    drawTraceGuide(ctx, w, h);
    function pos(ev) {
      var r = canvas.getBoundingClientRect();
      return [(ev.clientX - r.left) * (w / r.width), (ev.clientY - r.top) * (h / r.height)];
    }
    canvas.addEventListener("pointerdown", function (ev) {
      tracing = true;
      tracePts = [pos(ev)];
      canvas.setPointerCapture(ev.pointerId);
    });
    canvas.addEventListener("pointermove", function (ev) {
      if (!tracing) return;
      var p = pos(ev);
      tracePts.push(p);
      ctx.strokeStyle = "#f3d48a";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      var a = tracePts[tracePts.length - 2];
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(p[0], p[1]);
      ctx.stroke();
    });
    canvas.addEventListener("pointerup", function () {
      if (!tracing) return;
      tracing = false;
      if (coverage(state.targetShapeId, w, h, tracePts) >= 0.42) {
        if (dispatch({ type: "COMPLETE_TRACING", shapeId: state.targetShapeId })) {
          announce("모양을 따라갔어요.", "You followed the shape.");
          chime("ok");
          sparkle();
          render();
        }
      } else {
        el.hint.textContent = byLocale("선을 조금 더 따라가 봐요", "Follow the line a little more");
      }
    });
  }

  function shapePoints(id, w, h) {
    var cx = w / 2;
    var cy = h / 2;
    var r = Math.min(w, h) * 0.32;
    var pts = [];
    var i, a;
    if (id === "circle") {
      for (i = 0; i < 48; i++) {
        a = (i / 48) * Math.PI * 2;
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
    } else if (id === "heart") {
      for (i = 0; i < 48; i++) {
        a = (i / 48) * Math.PI * 2;
        var x = 16 * Math.pow(Math.sin(a), 3);
        var y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
        pts.push([cx + x * (r / 16), cy - y * (r / 16)]);
      }
    } else {
      for (i = 0; i < 10; i++) {
        a = -Math.PI / 2 + i * Math.PI / 5;
        var rad = i % 2 === 0 ? r : r * 0.42;
        pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
      }
    }
    return pts;
  }

  function drawTraceGuide(ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    var pts = shapePoints(state.targetShapeId, w, h);
    ctx.strokeStyle = "rgba(247,241,228,0.45)";
    ctx.lineWidth = 6;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function coverage(id, w, h, user) {
    if (!user || user.length < 10) return 0;
    var target = shapePoints(id, w, h);
    var tol = 18;
    var hit = 0;
    for (var i = 0; i < target.length; i++) {
      var ok = false;
      for (var j = 0; j < user.length; j++) {
        var dx = user[j][0] - target[i][0];
        var dy = user[j][1] - target[i][1];
        if (dx * dx + dy * dy <= tol * tol) { ok = true; break; }
      }
      if (ok) hit += 1;
    }
    return hit / target.length;
  }

  function renderScene2() {
    var html = titleBlock("별 씨앗", "Star Seeds");
    html += '<p class="count-readout" aria-live="polite">' + ui.pickedSeeds + " / " + state.countTarget + "</p>";
    html += "<p>" + pair("별 씨앗 " + state.countTarget + "개를 세요", "Count " + state.countTarget + " star seeds") + "</p>";
    html += '<div class="seed-field">';
    for (var i = 1; i <= 5; i++) {
      var on = i <= ui.pickedSeeds ? " is-picked" : "";
      html += '<button type="button" class="seed-btn' + on + '" data-seed="' + i + '" aria-label="' + i + '">' + i + "</button>";
    }
    html += "</div>";
    html += "<p>" + pair("새싹을 어떻게 도와줄까요?", "How shall we help the sprout?") + "</p>";
    html += '<div class="choice-row" style="grid-template-columns:1fr 1fr 1fr">';
    var icons = { water: "💧", song: "♪", moonlight: "☾" };
    for (var c = 0; c < catalog.choices.length; c++) {
      var ch = catalog.choices[c];
      var sel = state.causeChoice === ch.id ? " is-selected" : "";
      html +=
        '<button type="button" class="choice-btn' + sel + '" data-choice="' + ch.id + '" aria-label="' + escapeHtml(ch.nameKo + " " + ch.nameEn) + '">' +
        '<span class="choice-ico" aria-hidden="true">' + icons[ch.id] + "</span>" +
        pair(ch.nameKo, ch.nameEn) +
        "</button>";
    }
    html += "</div>";
    if (state.causeChoice) {
      var fx = CHOICE_BY[state.causeChoice];
      html += "<p>" + pair(fx.effectKo, fx.effectEn) + "</p>";
    }
    el.view.innerHTML = html;
    el.view.querySelectorAll("[data-seed]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var n = Number(btn.getAttribute("data-seed"));
        ui.pickedSeeds = n;
        announce(n + "개예요.", String(n));
        chime("ok");
        render();
      });
    });
    el.view.querySelectorAll("[data-choice]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (dispatch({ type: "MAKE_CHOICE", choiceId: btn.getAttribute("data-choice") })) {
          var fx = CHOICE_BY[state.causeChoice];
          announce(fx.effectKo, fx.effectEn);
          chime("ok");
          hopBuddy();
          render();
        }
      });
    });
    el.hint.textContent = state.scenesComplete[2]
      ? byLocale("이야기가 준비됐어요", "The story is ready")
      : byLocale("씨앗을 세고 새싹을 도와요", "Count seeds and help the sprout");
    setDock([
      {
        label: byLocale("이만큼이에요", "This many"),
        onClick: function () {
          if (!ui.pickedSeeds) return;
          if (dispatch({ type: "COMPLETE_COUNTING", count: ui.pickedSeeds })) {
            if (state.countingComplete) {
              announce("바로 그 숫자예요.", "That is the number.");
              chime("ok");
              sparkle();
            } else {
              announce(state.countTarget + "개를 찾아봐요.", "Find " + state.countTarget + ".");
              chime("no");
            }
            render();
          }
        }
      },
      {
        primary: true,
        label: byLocale("이야기 카드", "Story card"),
        disabled: !state.scenesComplete[2],
        onClick: function () {
          if (dispatch({ type: "FINISH_STORY" })) {
            announce("우리 이야기가 모였어요.", "Our story is ready.");
            chime("done");
            sparkle();
            render();
          }
        }
      }
    ]);
  }

  function renderFinale() {
    var ch = CHAR_BY[state.characterId] || catalog.characters[0];
    var pal = PAL_BY[state.paletteId] || catalog.palettes[0];
    var set = SET_BY[state.settingId] || catalog.settings[0];
    var choice = state.causeChoice ? CHOICE_BY[state.causeChoice] : null;
    var stars = "";
    for (var i = 0; i < 6; i++) stars += i < state.stars ? "✦" : "·";
    el.view.innerHTML =
      titleBlock("우리 이야기 카드", "Our story card") +
      '<div class="finale-card">' +
      characterSvg(ch.id) +
      "<p>" + pair(ch.nameKo + "의 " + set.nameKo, ch.nameEn + " at " + set.nameEn) + "</p>" +
      "<p>" + pair(pal.nameKo + " 빛깔", pal.nameEn + " colors") + "</p>" +
      '<p class="finale-stars" aria-label="' + state.stars + '">' + stars + "</p>" +
      '<div class="scene-line">' + pair("1. 색 정원에서 스티커와 빛깔", "1. Stickers and colors in the garden") + "</div>" +
      '<div class="scene-line">' + pair("2. 모양 길에서 따라 그리기", "2. Tracing on the shape path") + "</div>" +
      '<div class="scene-line">' + pair("3. 별 씨앗 " + state.countTarget + "개" + (choice ? ", " + choice.effectKo : ""), "3. " + state.countTarget + " seeds" + (choice ? ", " + choice.effectEn : "")) + "</div>" +
      "</div>";
    el.hint.textContent = byLocale("이 기기 안에만 저장돼요", "Saved only on this device");
    setDock([
      {
        label: byLocale("JSON 저장", "Save JSON"),
        onClick: exportCard
      },
      {
        primary: true,
        label: byLocale("인쇄하기", "Print"),
        onClick: printCard
      }
    ]);
  }

  function storyCard() {
    var ch = CHAR_BY[state.characterId];
    var pal = PAL_BY[state.paletteId];
    var set = SET_BY[state.settingId];
    var choice = state.causeChoice ? CHOICE_BY[state.causeChoice] : null;
    return {
      titleKo: "별빛 이야기 카드",
      titleEn: "Starlight Story Card",
      seed: state.seed,
      progress: state.progress,
      stars: state.stars,
      character: ch ? { id: ch.id, nameKo: ch.nameKo, nameEn: ch.nameEn } : null,
      palette: pal ? { id: pal.id, nameKo: pal.nameKo, nameEn: pal.nameEn } : null,
      setting: set ? { id: set.id, nameKo: set.nameKo, nameEn: set.nameEn } : null,
      scenes: [
        { id: "color-garden", complete: state.scenesComplete[0], stickers: state.activityCounts.stickers },
        { id: "shape-path", complete: state.scenesComplete[1], shape: state.targetShapeId },
        { id: "star-seeds", complete: state.scenesComplete[2], count: state.countTarget, choice: choice ? choice.id : null }
      ],
      learning: clone(state.learning),
      staysOnDevice: true
    };
  }

  function fillPrintCard() {
    var card = storyCard();
    var lines = [];
    lines.push("<p>" + escapeHtml((card.character && card.character.nameKo) || "") + " · " + escapeHtml((card.setting && card.setting.nameKo) || "") + "</p>");
    lines.push("<p>" + escapeHtml((card.palette && card.palette.nameKo) || "") + "</p>");
    lines.push("<p>✦ " + card.stars + " · " + card.progress + "%</p>");
    lines.push("<ol><li>색 정원</li><li>모양 길</li><li>별 씨앗 " + card.scenes[2].count + "</li></ol>");
    el.printBody.innerHTML = lines.join("");
  }

  function exportCard() {
    var blob = new Blob([JSON.stringify(storyCard(), null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    var url = URL.createObjectURL(blob);
    a.href = url;
    a.download = "starlight-story-card.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    global.setTimeout(function () { URL.revokeObjectURL(url); }, 800);
    announce("이야기 카드를 이 기기에 저장했어요.", "Saved the story card on this device.");
  }

  function printCard() {
    el.printCard.hidden = false;
    fillPrintCard();
    global.print();
    el.printCard.hidden = true;
  }

  function sparkle() {
    if (prefersReduce()) return;
    el.burst.hidden = false;
    el.burst.innerHTML = "";
    for (var i = 0; i < 10; i++) {
      var s = document.createElement("span");
      s.className = "spark";
      s.style.left = 20 + Math.random() * 60 + "%";
      s.style.top = 30 + Math.random() * 30 + "%";
      s.style.background = ["#f3d48a", "#f4b8c5", "#9ee0c5", "#8ec8ea"][i % 4];
      el.burst.appendChild(s);
    }
    global.setTimeout(function () {
      el.burst.hidden = true;
      el.burst.innerHTML = "";
    }, 720);
  }

  function renderParent() {
    el.parent.hidden = false;
    if (!ui.parentGate) {
      el.parent.innerHTML =
        '<div class="parent-sheet" role="dialog" aria-labelledby="gate-title">' +
        '<h2 id="gate-title">어른 확인</h2>' +
        "<p>7 + 5 = ? · Adult check</p>" +
        '<div class="gate-grid">' +
        '<button type="button" class="gate-num" data-g="10">10</button>' +
        '<button type="button" class="gate-num" data-g="12">12</button>' +
        '<button type="button" class="gate-num" data-g="9">9</button>' +
        "</div>" +
        '<button type="button" class="ghost" id="gate-cancel">' + byLocale("닫기", "Close") + "</button>" +
        "</div>";
      el.parent.querySelectorAll("[data-g]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (btn.getAttribute("data-g") === "12") {
            ui.parentGate = true;
            renderParent();
          } else {
            closeParent();
          }
        });
      });
      document.getElementById("gate-cancel").addEventListener("click", closeParent);
      return;
    }
    var learn = [];
    if (state.learning.colors) learn.push(byLocale("빛깔", "Colors"));
    if (state.learning.shapes) learn.push(byLocale("모양", "Shapes"));
    if (state.learning.counting) learn.push(byLocale("세기", "Counting"));
    el.parent.innerHTML =
      '<div class="parent-sheet" role="dialog" aria-labelledby="parent-title">' +
      '<h2 id="parent-title">' + byLocale("어른 보기", "Parent view") + "</h2>" +
      "<p>" + byLocale("이 기기 안의 진행과 설정만 보여요. 광고, 계정, 채팅, 위치, 카메라, 외부 링크가 없어요.", "Local progress and settings only. No ads, accounts, chat, location, camera, or external links.") + "</p>" +
      '<div class="stat-pills">' +
      '<span class="pill">' + byLocale("별", "Stars") + " " + state.stars + "</span>" +
      '<span class="pill">' + byLocale("걸음", "Progress") + " " + state.progress + "%</span>" +
      '<span class="pill">' + byLocale("장면", "Scenes") + " " + state.scenesComplete.filter(Boolean).length + "/3</span>" +
      '<span class="pill">' + (learn.length ? learn.join(" · ") : byLocale("아직 배움 없음", "No learning yet")) + "</span>" +
      "</div>" +
      "<ul>" +
      "<li>localStorage · " + SESSION_KEY + "</li>" +
      "<li>localStorage · " + SETTINGS_KEY + "</li>" +
      "<li>" + byLocale("아이 이름이나 사진은 저장하지 않아요.", "No child name or photo is stored.") + "</li>" +
      "</ul>" +
      '<div class="parent-row"><button type="button" class="ghost" id="p-lang">' + (settings.locale === "en" ? "한국어 먼저" : "English first") + "</button>" +
      '<button type="button" class="ghost" id="p-mute">' + (settings.muted ? byLocale("소리 켜기", "Unmute") : byLocale("소리 끄기", "Mute")) + "</button></div>" +
      '<div class="parent-row"><button type="button" class="ghost" id="p-motion">' + (settings.reducedMotion ? byLocale("움직임 켜기", "Full motion") : byLocale("차분한 움직임", "Calm motion")) + "</button>" +
      '<button type="button" class="ghost" id="p-export">' + byLocale("이야기 JSON", "Story JSON") + "</button></div>" +
      '<div class="parent-row"><button type="button" class="ghost" id="p-print">' + byLocale("인쇄", "Print") + "</button>" +
      '<button type="button" class="ghost" id="p-reset">' + byLocale("이야기 초기화", "Reset story") + "</button></div>" +
      '<button type="button" class="primary" id="p-close">' + byLocale("닫기", "Close") + "</button>" +
      "</div>";
    document.getElementById("p-lang").addEventListener("click", function () {
      settings.locale = settings.locale === "en" ? "ko" : "en";
      persist();
      render();
    });
    document.getElementById("p-mute").addEventListener("click", function () {
      settings.muted = !settings.muted;
      if (settings.muted && global.speechSynthesis) speechSynthesis.cancel();
      persist();
      render();
    });
    document.getElementById("p-motion").addEventListener("click", function () {
      settings.reducedMotion = !settings.reducedMotion;
      persist();
      render();
    });
    document.getElementById("p-export").addEventListener("click", exportCard);
    document.getElementById("p-print").addEventListener("click", printCard);
    document.getElementById("p-reset").addEventListener("click", function () {
      state = apply(state, { type: "RESET" });
      ui.screen = "welcome";
      ui.seq = [];
      ui.pickedSeeds = 0;
      persist();
      render();
    });
    document.getElementById("p-close").addEventListener("click", closeParent);
  }

  function closeParent() {
    ui.parentOpen = false;
    ui.parentGate = false;
    el.parent.hidden = true;
    el.parent.innerHTML = "";
    el.parentBtn.classList.remove("is-holding");
  }

  function startHold() {
    el.parentBtn.classList.add("is-holding");
    ui.holdTimer = global.setTimeout(function () {
      ui.holdTimer = 0;
      ui.parentOpen = true;
      ui.parentGate = false;
      announce("어른 확인이 열렸어요.", "Adult check opened.");
      render();
    }, 1800);
  }

  function endHold() {
    el.parentBtn.classList.remove("is-holding");
    if (ui.holdTimer) {
      global.clearTimeout(ui.holdTimer);
      ui.holdTimer = 0;
    }
  }

  function initSky() {
    var canvas = el.sky;
    var ctx = canvas.getContext("2d");
    fireflies = [];
    for (var i = 0; i < 22; i++) {
      fireflies.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.6 + Math.random() * 1.6,
        s: 0.15 + Math.random() * 0.35,
        p: Math.random() * Math.PI * 2
      });
    }
    function resize() {
      canvas.width = global.innerWidth;
      canvas.height = global.innerHeight;
    }
    resize();
    global.addEventListener("resize", resize);
    function tick(ts) {
      skyRaf = global.requestAnimationFrame(tick);
      if (document.hidden) return;
      var w = canvas.width;
      var h = canvas.height;
      ctx.fillStyle = "#14182b";
      ctx.fillRect(0, 0, w, h);
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#14182b");
      g.addColorStop(1, "#1c2b3a");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      var reduce = prefersReduce();
      for (var i = 0; i < fireflies.length; i++) {
        var f = fireflies[i];
        if (!reduce) {
          f.p += 0.01;
          f.x += Math.cos(f.p) * 0.0007 * f.s;
          f.y += Math.sin(f.p * 0.8) * 0.0005 * f.s;
          if (f.x < 0) f.x += 1;
          if (f.x > 1) f.x -= 1;
          if (f.y < 0) f.y += 1;
          if (f.y > 1) f.y -= 1;
        }
        ctx.beginPath();
        ctx.fillStyle = i % 3 === 0 ? "rgba(243,212,138,0.85)" : "rgba(158,224,197,0.75)";
        ctx.arc(f.x * w, f.y * h, f.r + (reduce ? 0 : Math.sin(ts / 400 + f.p) * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    skyRaf = global.requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        global.cancelAnimationFrame(skyRaf);
      } else {
        skyRaf = global.requestAnimationFrame(tick);
      }
    });
  }

  function bindChrome() {
    el.replay.addEventListener("click", function () {
      announce(ui.lastCue.ko, ui.lastCue.en);
      chime("ok");
    });
    el.mute.addEventListener("click", function () {
      settings.muted = !settings.muted;
      if (settings.muted && global.speechSynthesis) speechSynthesis.cancel();
      persist();
      applyChrome();
    });
    el.motion.addEventListener("click", function () {
      settings.reducedMotion = !settings.reducedMotion;
      persist();
      applyChrome();
    });
    el.parentBtn.addEventListener("pointerdown", function (ev) {
      if (ev.button && ev.button !== 0) return;
      startHold();
    });
    el.parentBtn.addEventListener("pointerup", endHold);
    el.parentBtn.addEventListener("pointerleave", endHold);
    el.parentBtn.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") {
        if (!ui.holdTimer) startHold();
        ev.preventDefault();
      }
    });
    el.parentBtn.addEventListener("keyup", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") endHold();
    });
    document.addEventListener("pointerdown", unlockAudio, { once: true });
    document.addEventListener("keydown", unlockAudio, { once: true });
    el.parent.addEventListener("click", function (ev) {
      if (ev.target === el.parent) closeParent();
    });
  }

  function registerWorker() {
    if (!("serviceWorker" in navigator)) return;
    if (location.protocol === "file:") return;
    navigator.serviceWorker.register("./service-worker.js").catch(function () {});
  }

  function boot() {
    loadPersisted();
    if (global.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) {
      settings.reducedMotion = true;
    }
    bindChrome();
    initSky();
    registerWorker();
    render();
    ui.lastCue = { ko: "별빛 이야기 정원에 온 걸 환영해요.", en: "Welcome to Starlight Story Garden." };
    el.live.textContent = byLocale(ui.lastCue.ko, ui.lastCue.en);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})(typeof window !== "undefined" ? window : globalThis);
