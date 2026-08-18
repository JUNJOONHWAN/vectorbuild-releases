(function () {
  "use strict";

  var RANGES = {
    silicaPct: [45, 75],
    temperatureC: [700, 1250],
    waterWtPct: [0.1, 7],
    chamberPressureMPa: [20, 300],
    ventRadiusM: [5, 100],
    magmaVolumeKm3: [0.01, 100],
    windSpeedMps: [0, 40],
    windDirectionDeg: [0, 359],
    seed: [-1e12, 1e12]
  };

  var DEFAULTS = {
    silicaPct: 59,
    temperatureC: 940,
    waterWtPct: 4.4,
    chamberPressureMPa: 180,
    ventRadiusM: 24,
    magmaVolumeKm3: 1.6,
    windSpeedMps: 10,
    windDirectionDeg: 200,
    seed: 42
  };

  var PRESETS = {
    shield: {
      silicaPct: 49,
      temperatureC: 1185,
      waterWtPct: 0.45,
      chamberPressureMPa: 55,
      ventRadiusM: 48,
      magmaVolumeKm3: 3.2,
      windSpeedMps: 8,
      windDirectionDeg: 80,
      seed: 11
    },
    stratovolcano: {
      silicaPct: 63,
      temperatureC: 890,
      waterWtPct: 4.1,
      chamberPressureMPa: 155,
      ventRadiusM: 18,
      magmaVolumeKm3: 0.85,
      windSpeedMps: 16,
      windDirectionDeg: 270,
      seed: 27
    },
    caldera: {
      silicaPct: 74,
      temperatureC: 760,
      waterWtPct: 6.2,
      chamberPressureMPa: 250,
      ventRadiusM: 92,
      magmaVolumeKm3: 68,
      windSpeedMps: 22,
      windDirectionDeg: 45,
      seed: 88
    }
  };

  var STYLE_RANK = { effusive: 0, mixed: 1, explosive: 2 };
  var PHASES = ["unrest", "ascent", "fragment", "climax", "waning"];
  var PHASE_ENDS = [8, 16, 24, 42, 60];

  function clamp(x, a, b) {
    return Math.min(b, Math.max(a, x));
  }

  function finite(x, fallback) {
    return typeof x === "number" && Number.isFinite(x) ? x : fallback;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function invlerp(a, b, x) {
    return (x - a) / (b - a);
  }

  function roundTo(x, n) {
    var p = Math.pow(10, n);
    return Math.round(x * p) / p;
  }

  function hashSeed(n) {
    var x = Math.imul(finite(n, 0) ^ 0x9e3779b9, 0x85ebca6b);
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
    return (x ^ (x >>> 16)) >>> 0;
  }

  function mulberry32(a) {
    var t = a >>> 0;
    return function () {
      t += 0x6d2b79f5;
      var x = t;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  function normalizeInput(raw) {
    raw = raw && typeof raw === "object" ? raw : {};
    var out = {};
    Object.keys(RANGES).forEach(function (key) {
      var range = RANGES[key];
      var value = finite(Number(raw[key]), DEFAULTS[key]);
      if (key === "windDirectionDeg") {
        value = ((value % 360) + 360) % 360;
        if (value > 359) value = 359;
      } else {
        value = clamp(value, range[0], range[1]);
      }
      out[key] = value;
    });
    return out;
  }

  function computeModel(input) {
    var silica = input.silicaPct;
    var tempC = input.temperatureC;
    var water = input.waterWtPct;
    var pCh = input.chamberPressureMPa;
    var radius = input.ventRadiusM;
    var volume = input.magmaVolumeKm3;
    var wind = input.windSpeedMps;

    var silicaN = invlerp(45, 75, silica);
    var tempN = invlerp(700, 1250, tempC);
    var waterN = invlerp(0.1, 7, water);
    var pressN = invlerp(20, 300, pCh);
    var radN = invlerp(5, 100, radius);
    var volN = invlerp(Math.log10(0.01), Math.log10(100), Math.log10(volume));
    var windN = invlerp(0, 40, wind);

    // log10 η = 2.35 + 7.55·S − 3.55·Θ − 1.15·log10(1+2.1 w)
    // S↑ ⇒ η↑ ; Θ↑ ⇒ η↓ ; water lowers η but is independent of the two required axes.
    var logVisc =
      2.35 +
      7.55 * silicaN -
      3.55 * tempN -
      1.15 * Math.log10(1 + 2.1 * water);
    logVisc = clamp(logVisc, 1, 12);
    var viscosityPaS = Math.pow(10, logVisc);

    // P_gas = 4 + 0.42 P_ch + 11.5 w   (both partial derivatives positive)
    var gasPressureMPa = clamp(4 + 0.42 * pCh + 11.5 * water, 1, 280);

    var gasN = invlerp(1, 280, gasPressureMPa);
    var logViscN = invlerp(1, 12, logVisc);
    // Gas weight dominates water's viscosity drop so water still raises explosivity.
    var fragility = clamp(0.66 * gasN + 0.34 * logViscN, 0, 1);

    var eruptionStyle =
      fragility < 0.36 ? "effusive" : fragility < 0.56 ? "mixed" : "explosive";

    var veiRaw = volN * 5.05 + fragility * 3.15 + radN * 0.25;
    var veiEstimate = clamp(Math.round(veiRaw), 0, 8);

    var plumeBase =
      eruptionStyle === "effusive"
        ? 0.25 + 2.2 * volN + 1.4 * fragility + 1.6 * radN
        : 1.8 + 9.5 * volN + 28 * fragility * (0.45 + 0.55 * volN) + 4.5 * radN;
    var plumeHeightKm = clamp(plumeBase, 0.1, 50);

    var mobility = 1 / (1 + Math.pow(viscosityPaS / 1e5, 0.34));
    var effusion =
      eruptionStyle === "explosive" ? 0.07 : eruptionStyle === "mixed" ? 0.42 : 1;
    var lavaRunoutKm = clamp(
      0.12 + Math.pow(volume, 0.46) * 17.5 * mobility * effusion * (0.75 + 0.4 * radN),
      0.05,
      180
    );

    var pfStyle =
      eruptionStyle === "effusive" ? 0.04 : eruptionStyle === "mixed" ? 0.42 : 1;
    var pyroclasticFlowKm = clamp(
      pfStyle * Math.pow(volume, 0.37) * (3.2 + 24 * fragility),
      0,
      80
    );

    var ashCore =
      plumeHeightKm *
      (0.28 + 1.15 * fragility) *
      Math.pow(volume, 0.2) *
      (0.7 + 0.45 * (1 - effusion));
    var ashfallRadiusKm = clamp(ashCore * (1 + 1.35 * windN), 0.2, 420);

    var hazardScore = clamp(
      14 * (veiEstimate / 8) +
        24 * fragility +
        18 * Math.min(1, ashfallRadiusKm / 160) +
        18 * Math.min(1, pyroclasticFlowKm / 42) +
        10 * Math.min(1, lavaRunoutKm / 55) +
        16 * volN,
      0,
      100
    );

    var styleKo =
      eruptionStyle === "effusive"
        ? "분출형"
        : eruptionStyle === "mixed"
          ? "혼합형"
          : "폭발형";

    var explanations = [
      "점도 η ≈ 10^" +
        logVisc.toFixed(2) +
        " Pa·s 는 실리카가 높을수록, 온도가 낮을수록 커집니다. Viscosity rises with silica and falls with temperature.",
      "가스 압력 " +
        gasPressureMPa.toFixed(1) +
        " MPa 는 용존 수분과 마그마방 압력의 단조 증가 함수입니다. Gas pressure increases with water and chamber pressure.",
      "파쇄 지수 " +
        fragility.toFixed(2) +
        " 로 분화 양식은 " +
        styleKo +
        " (" +
        eruptionStyle +
        ") 입니다. Higher gas pressure cannot make the style less explosive.",
      "VEI ≈ " +
        veiEstimate +
        ", 분연주 " +
        plumeHeightKm.toFixed(1) +
        " km. 부피와 폭발성이 분연주를 키우고, 풍속은 화산재를 풍하 방향으로 늘립니다.",
      "용암 도달 " +
        lavaRunoutKm.toFixed(1) +
        " km 는 점도와 양식에만 의존하며 바람은 늘리지 않습니다. Wind stretches ash, not lava.",
      "이 수치는 교육용 유계 모형이며 실제 예보가 아닙니다. Outputs are a bounded classroom model, not a forecast."
    ];

    return {
      silicaPct: silica,
      temperatureC: tempC,
      waterWtPct: water,
      chamberPressureMPa: pCh,
      ventRadiusM: radius,
      magmaVolumeKm3: volume,
      windSpeedMps: wind,
      windDirectionDeg: input.windDirectionDeg,
      seed: input.seed,
      viscosityPaS: viscosityPaS,
      gasPressureMPa: gasPressureMPa,
      eruptionStyle: eruptionStyle,
      veiEstimate: veiEstimate,
      plumeHeightKm: plumeHeightKm,
      lavaRunoutKm: lavaRunoutKm,
      pyroclasticFlowKm: pyroclasticFlowKm,
      ashfallRadiusKm: ashfallRadiusKm,
      hazardScore: hazardScore,
      explanations: explanations,
      _meta: {
        silicaN: silicaN,
        tempN: tempN,
        waterN: waterN,
        pressN: pressN,
        radN: radN,
        volN: volN,
        windN: windN,
        logVisc: logVisc,
        fragility: fragility,
        mobility: mobility
      }
    };
  }

  var PUBLIC_KEYS = [
    "silicaPct",
    "temperatureC",
    "waterWtPct",
    "chamberPressureMPa",
    "ventRadiusM",
    "magmaVolumeKm3",
    "windSpeedMps",
    "windDirectionDeg",
    "seed",
    "viscosityPaS",
    "gasPressureMPa",
    "eruptionStyle",
    "veiEstimate",
    "plumeHeightKm",
    "lavaRunoutKm",
    "pyroclasticFlowKm",
    "ashfallRadiusKm",
    "hazardScore",
    "explanations"
  ];

  function toPublic(model) {
    var out = {};
    PUBLIC_KEYS.forEach(function (key) {
      out[key] = model[key];
    });
    return out;
  }

  function simulate(raw) {
    return toPublic(computeModel(normalizeInput(raw)));
  }

  var VolcanoLab = {
    simulate: simulate,
    defaults: Object.assign({}, DEFAULTS),
    presets: {
      shield: Object.assign({}, PRESETS.shield),
      stratovolcano: Object.assign({}, PRESETS.stratovolcano),
      caldera: Object.assign({}, PRESETS.caldera)
    }
  };

  if (typeof window !== "undefined") {
    window.VolcanoLab = VolcanoLab;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = VolcanoLab;
  }

  if (typeof document === "undefined") {
    return;
  }

  var state = {
    input: Object.assign({}, DEFAULTS),
    output: computeModel(DEFAULTS),
    running: false,
    simTime: 0,
    speed: 1,
    raf: 0,
    lastTs: 0,
    phase: "unrest",
    snapshot: null,
    particles: { plume: [], lava: [], ash: [], pf: [], glow: [] },
    reduceMotion: false
  };

  var sectionCanvas = document.getElementById("section-canvas");
  var mapCanvas = document.getElementById("map-canvas");
  var sectionCtx = sectionCanvas.getContext("2d");
  var mapCtx = mapCanvas.getContext("2d");

  var SLIDERS = [
    { key: "silicaPct", ko: "실리카", en: "Silica", unit: "wt%", step: 0.1, digits: 1 },
    { key: "temperatureC", ko: "마그마 온도", en: "Temperature", unit: "°C", step: 1, digits: 0 },
    { key: "waterWtPct", ko: "용존 수분", en: "Dissolved water", unit: "wt%", step: 0.1, digits: 1 },
    { key: "chamberPressureMPa", ko: "마그마방 압력", en: "Chamber pressure", unit: "MPa", step: 1, digits: 0 },
    { key: "ventRadiusM", ko: "화도 반경", en: "Conduit radius", unit: "m", step: 1, digits: 0 },
    { key: "magmaVolumeKm3", ko: "마그마 부피", en: "Magma volume", unit: "km³", step: 0.01, digits: 2 },
    { key: "windSpeedMps", ko: "풍속", en: "Wind speed", unit: "m/s", step: 0.5, digits: 1 },
    { key: "windDirectionDeg", ko: "풍향(풍하)", en: "Wind toward", unit: "°", step: 1, digits: 0 },
    { key: "seed", ko: "결정론 시드", en: "Seed", unit: "", step: 1, digits: 0, min: 0, max: 9999 }
  ];

  var METRICS = [
    { key: "viscosityPaS", ko: "점도", en: "Viscosity", unit: "Pa·s", tone: "hot", fmt: fmtSci },
    { key: "gasPressureMPa", ko: "가스 압력", en: "Gas pressure", unit: "MPa", tone: "ice", fmt: function (v) { return v.toFixed(1); } },
    { key: "eruptionStyle", ko: "분화 양식", en: "Style", unit: "", tone: "warn", fmt: fmtStyle },
    { key: "veiEstimate", ko: "VEI 추정", en: "VEI", unit: "", tone: "hot", fmt: function (v) { return String(v); } },
    { key: "plumeHeightKm", ko: "분연주 고도", en: "Plume height", unit: "km", tone: "ice", fmt: function (v) { return v.toFixed(1); } },
    { key: "lavaRunoutKm", ko: "용암 도달", en: "Lava runout", unit: "km", tone: "hot", fmt: function (v) { return v.toFixed(1); } },
    { key: "pyroclasticFlowKm", ko: "화쇄류 도달", en: "PF reach", unit: "km", tone: "warn", fmt: function (v) { return v.toFixed(1); } },
    { key: "ashfallRadiusKm", ko: "화산재 반경", en: "Ashfall radius", unit: "km", tone: "ok", fmt: function (v) { return v.toFixed(1); } },
    { key: "hazardScore", ko: "위험 점수", en: "Hazard", unit: "/100", tone: "warn", fmt: function (v) { return v.toFixed(0); } }
  ];

  function fmtSci(v) {
    if (v >= 1e4) return v.toExponential(2);
    if (v >= 100) return v.toFixed(0);
    return v.toFixed(1);
  }

  function fmtStyle(v) {
    if (v === "effusive") return "분출 · effusive";
    if (v === "mixed") return "혼합 · mixed";
    return "폭발 · explosive";
  }

  function phaseIndex(t) {
    for (var i = 0; i < PHASE_ENDS.length; i++) {
      if (t < PHASE_ENDS[i]) return i;
    }
    return PHASES.length - 1;
  }

  function phaseProgress(t) {
    var i = phaseIndex(t);
    var start = i === 0 ? 0 : PHASE_ENDS[i - 1];
    var end = PHASE_ENDS[i];
    return { name: PHASES[i], index: i, local: clamp((t - start) / (end - start), 0, 1) };
  }

  function activityAt(t, style) {
    var p = phaseProgress(t);
    var explosive = style !== "effusive";
    var rise = 0;
    if (p.name === "unrest") rise = 0.08 * p.local;
    else if (p.name === "ascent") rise = 0.08 + 0.25 * p.local;
    else if (p.name === "fragment") rise = 0.33 + 0.35 * p.local;
    else if (p.name === "climax") rise = 0.68 + 0.32 * Math.sin(p.local * Math.PI * 0.5);
    else rise = Math.max(0.08, 1 - 0.85 * p.local);
    return {
      phase: p,
      unrest: p.name === "unrest" ? p.local : 1,
      ascent: p.index >= 1 ? (p.name === "ascent" ? p.local : 1) : 0,
      vent: p.index >= 2 ? rise : 0,
      climax: p.name === "climax" ? p.local : p.index > 3 ? 1 : 0,
      wane: p.name === "waning" ? p.local : 0,
      plume: explosive ? rise : rise * 0.22,
      lava: style === "explosive" ? rise * 0.12 : rise,
      pf: style === "effusive" ? rise * 0.05 : rise * (style === "mixed" ? 0.55 : 1),
      ash: explosive ? rise : rise * 0.15
    };
  }

  function buildSliders() {
    var root = document.getElementById("slider-grid");
    root.innerHTML = "";
    SLIDERS.forEach(function (spec) {
      var range = [spec.min != null ? spec.min : RANGES[spec.key][0], spec.max != null ? spec.max : RANGES[spec.key][1]];
      var wrap = document.createElement("div");
      wrap.className = "slider";
      var id = "in-" + spec.key;
      wrap.innerHTML =
        '<div class="slider-top">' +
        '<label for="' + id + '">' + spec.ko + '<span class="en">' + spec.en + "</span></label>" +
        '<output id="' + id + '-out" for="' + id + '"></output>' +
        "</div>" +
        '<input id="' + id + '" type="range" min="' + range[0] + '" max="' + range[1] +
        '" step="' + spec.step + '" value="' + state.input[spec.key] + '" />';
      root.appendChild(wrap);
      var input = wrap.querySelector("input");
      input.addEventListener("input", function () {
        state.input[spec.key] = Number(input.value);
        recompute();
        paintControls();
        drawAll();
      });
    });
  }

  function buildReadouts() {
    var root = document.getElementById("readout-grid");
    root.innerHTML = "";
    METRICS.forEach(function (m) {
      var el = document.createElement("article");
      el.className = "metric";
      el.dataset.tone = m.tone;
      el.id = "metric-" + m.key;
      el.innerHTML =
        '<p class="label">' + m.ko + " · " + m.en + "</p>" +
        '<p class="value" id="val-' + m.key + '">—</p>';
      root.appendChild(el);
    });
  }

  function paintControls() {
    SLIDERS.forEach(function (spec) {
      var input = document.getElementById("in-" + spec.key);
      var out = document.getElementById("in-" + spec.key + "-out");
      if (!input || !out) return;
      var value = state.input[spec.key];
      input.value = String(value);
      var shown = spec.key === "magmaVolumeKm3" && value >= 10 ? value.toFixed(1) : value.toFixed(spec.digits);
      out.textContent = shown + (spec.unit ? " " + spec.unit : "");
    });
    document.querySelectorAll("[data-preset]").forEach(function (btn) {
      var key = btn.getAttribute("data-preset");
      var active = PRESETS[key] && almostEqualInput(state.input, PRESETS[key]);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function almostEqualInput(a, b) {
    return Object.keys(RANGES).every(function (k) {
      return Math.abs(a[k] - b[k]) < 1e-6;
    });
  }

  function paintOutputs() {
    var o = state.output;
    METRICS.forEach(function (m) {
      var el = document.getElementById("val-" + m.key);
      if (!el) return;
      var v = o[m.key];
      el.textContent = m.fmt(v) + (m.unit ? " " + m.unit : "");
    });
    var act = activityAt(state.simTime, o.eruptionStyle);
    state.phase = act.phase.name;
    var names = {
      unrest: "불안기 · Unrest",
      ascent: "상승 · Ascent",
      fragment: "파쇄/분출 · Fragmentation / effusion",
      climax: "절정 · Climax",
      waning: "쇠퇴 · Waning"
    };
    document.getElementById("phase-label").textContent = names[act.phase.name];
    document.querySelectorAll("#phase-timeline li").forEach(function (li, i) {
      li.classList.toggle("is-active", i === act.phase.index);
      li.classList.toggle("is-done", i < act.phase.index);
    });
    document.getElementById("wall-clock").textContent = "T+" + state.simTime.toFixed(1) + " s";
    var status =
      "모형 시각 " +
      state.simTime.toFixed(1) +
      " s · " +
      names[act.phase.name] +
      " · " +
      fmtStyle(o.eruptionStyle) +
      " · 위험 " +
      o.hazardScore.toFixed(0) +
      "/100";
    document.getElementById("status-line").textContent = status;

    var story = document.getElementById("story-body");
    story.innerHTML = "";
    o.explanations.forEach(function (line) {
      var p = document.createElement("p");
      p.textContent = line;
      story.appendChild(p);
    });
    paintCompare();
  }

  function recompute() {
    state.input = normalizeInput(state.input);
    state.output = computeModel(state.input);
    paintOutputs();
  }

  function applyPreset(name) {
    if (!PRESETS[name]) return;
    state.input = Object.assign({}, PRESETS[name]);
    recompute();
    paintControls();
    seedParticles(true);
    drawAll();
  }

  function setRunning(on) {
    state.running = on;
    var btn = document.getElementById("btn-toggle");
    btn.textContent = on ? "일시정지 · Pause" : "시작 · Start";
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    if (on) {
      state.lastTs = 0;
      if (!state.raf) state.raf = requestAnimationFrame(tick);
    } else if (state.raf) {
      cancelAnimationFrame(state.raf);
      state.raf = 0;
    }
  }

  function resetSim() {
    setRunning(false);
    state.simTime = 0;
    seedParticles(true);
    paintOutputs();
    drawAll();
  }

  function stepSim() {
    advance(0.35);
    paintOutputs();
    drawAll();
  }

  function advance(dt) {
    state.simTime = Math.min(60, state.simTime + dt);
    updateParticles(dt);
  }

  function tick(ts) {
    if (!state.running) {
      state.raf = 0;
      return;
    }
    if (!state.lastTs) state.lastTs = ts;
    var dt = Math.min(0.05, (ts - state.lastTs) / 1000) * state.speed;
    state.lastTs = ts;
    advance(dt);
    paintOutputs();
    drawAll();
    if (state.simTime >= 60) {
      setRunning(false);
      return;
    }
    state.raf = requestAnimationFrame(tick);
  }

  function seedParticles(clear) {
    if (clear) {
      state.particles = { plume: [], lava: [], ash: [], pf: [], glow: [] };
    }
    var rng = mulberry32(hashSeed(state.input.seed));
    if (state.particles.glow.length < 40) {
      for (var i = state.particles.glow.length; i < 40; i++) {
        state.particles.glow.push({
          a: rng() * Math.PI * 2,
          r: 0.2 + rng() * 0.75,
          s: 0.4 + rng() * 0.8
        });
      }
    }
  }

  function spawnBounded(list, n, factory, cap) {
    var room = Math.max(0, cap - list.length);
    var count = Math.min(n, room);
    for (var i = 0; i < count; i++) list.push(factory());
  }

  function updateParticles(dt) {
    var o = state.output;
    var act = activityAt(state.simTime, o.eruptionStyle);
    var rng = mulberry32(hashSeed(state.input.seed + Math.floor(state.simTime * 20)));
    var windAng = ((state.input.windDirectionDeg - 90) * Math.PI) / 180;
    var wind = state.input.windSpeedMps;

    if (!state.reduceMotion) {
      spawnBounded(
        state.particles.plume,
        Math.floor(act.plume * 8 + act.ash * 4),
        function () {
          return {
            x: lerp(-6, 6, rng()),
            y: 0,
            vx: Math.cos(windAng) * wind * 0.08 + (rng() - 0.5) * 8,
            vy: -(18 + rng() * 22 + o.plumeHeightKm * 0.35),
            life: 1,
            decay: 0.18 + rng() * 0.22,
            kind: rng() < act.ash ? "ash" : "gas"
          };
        },
        180
      );
      spawnBounded(
        state.particles.lava,
        Math.floor(act.lava * 5),
        function () {
          var side = rng() < 0.5 ? -1 : 1;
          return {
            x: side * (8 + rng() * 6),
            y: 0,
            vx: side * (10 + rng() * 16) * (0.4 + o._meta.mobility),
            vy: 8 + rng() * 10,
            life: 1,
            decay: 0.12 + rng() * 0.12
          };
        },
        90
      );
      spawnBounded(
        state.particles.pf,
        Math.floor(act.pf * 6),
        function () {
          var side = rng() < 0.5 ? -1 : 1;
          return {
            x: side * 4,
            y: 0,
            vx: side * (22 + rng() * 18),
            vy: 16 + rng() * 14,
            life: 1,
            decay: 0.2 + rng() * 0.15
          };
        },
        110
      );
    }

    function stepList(list, extra) {
      for (var i = list.length - 1; i >= 0; i--) {
        var p = list[i];
        extra(p, dt);
        p.life -= p.decay * dt;
        if (p.life <= 0) list.splice(i, 1);
      }
    }

    stepList(state.particles.plume, function (p, d) {
      p.x += p.vx * d;
      p.y += p.vy * d;
      p.vy += 6 * d;
      p.vx += Math.cos(windAng) * wind * 0.35 * d;
    });
    stepList(state.particles.lava, function (p, d) {
      p.x += p.vx * d;
      p.y += p.vy * d;
      p.vy += 18 * d;
    });
    stepList(state.particles.pf, function (p, d) {
      p.x += p.vx * d;
      p.y += p.vy * d;
    });
  }

  function fitCanvas(canvas, ctx) {
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(1, Math.round(rect.width * dpr));
    var h = Math.max(1, Math.round(rect.width * 0.72 * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return { w: w, h: h, dpr: dpr };
  }

  function drawAll() {
    drawSection();
    drawMap();
  }

  function edificeShape(xNorm, silicaN, volN, caldera) {
    var steep = 0.55 + silicaN * 1.35;
    var width = 1.15 - silicaN * 0.35 + volN * 0.15;
    var y = Math.pow(Math.abs(xNorm) / width, steep);
    if (caldera && Math.abs(xNorm) < 0.22 + volN * 0.08) {
      y += 0.16 - Math.abs(xNorm) * 0.45;
    }
    return clamp(y, 0, 1.35);
  }

  function mountainPath(ctx, w, h, baseY, peakY, half, silicaN, volN, caldera) {
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, baseY + 8);
    for (var i = 0; i <= 80; i++) {
      var xn = (i / 80) * 2 - 1;
      var elev = 1 - edificeShape(xn, silicaN, volN, caldera);
      var x = w / 2 + xn * half;
      var y = lerp(baseY, peakY, clamp(elev, 0, 1));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, baseY + 8);
    ctx.lineTo(w, h);
    ctx.closePath();
  }

  function drawSection() {
    var ctx = sectionCtx;
    var dim = fitCanvas(sectionCanvas, ctx);
    var w = dim.w;
    var h = dim.h;
    var o = state.output;
    var m = o._meta;
    var act = activityAt(state.simTime, o.eruptionStyle);
    var rng = mulberry32(hashSeed(state.input.seed));

    ctx.fillStyle = "#0b0c10";
    ctx.fillRect(0, 0, w, h);

    var gSky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    gSky.addColorStop(0, "#10141c");
    gSky.addColorStop(0.55, "#1c222c");
    gSky.addColorStop(1, "#2c261f");
    ctx.fillStyle = gSky;
    ctx.fillRect(0, 0, w, h * 0.64);

    ctx.fillStyle = "rgba(255,255,255,0.35)";
    for (var s = 0; s < 28; s++) {
      ctx.globalAlpha = 0.15 + rng() * 0.4;
      ctx.fillRect(rng() * w, rng() * h * 0.35, dim.dpr, dim.dpr);
    }
    ctx.globalAlpha = 1;

    var caldera = m.volN > 0.72 && m.silicaN > 0.7;
    var baseY = h * 0.78;
    var peakY = h * (0.3 - m.volN * 0.04);
    var half = w * (0.42 + (1 - m.silicaN) * 0.08);

    mountainPath(ctx, w, h, baseY, peakY, half, m.silicaN, m.volN, caldera);
    var rock = ctx.createLinearGradient(0, peakY, 0, h);
    rock.addColorStop(0, "#6a6158");
    rock.addColorStop(0.4, "#3f3832");
    rock.addColorStop(1, "#161310");
    ctx.fillStyle = rock;
    ctx.fill();

    ctx.save();
    mountainPath(ctx, w, h, baseY, peakY, half, m.silicaN, m.volN, caldera);
    ctx.clip();
    var cut = ctx.createLinearGradient(0, 0, w, 0);
    cut.addColorStop(0, "rgba(0,0,0,0.28)");
    cut.addColorStop(0.48, "rgba(255,200,120,0.05)");
    cut.addColorStop(1, "rgba(0,0,0,0.32)");
    ctx.fillStyle = cut;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();

    var chX = w / 2;
    var chY = h * 0.78;
    var chRx = w * (0.13 + m.volN * 0.07);
    var chRy = h * (0.08 + m.volN * 0.05 + act.unrest * 0.012);

    ctx.strokeStyle = "rgba(255, 186, 92, 0.35)";
    ctx.lineWidth = 2 * dim.dpr;
    ctx.beginPath();
    ctx.ellipse(chX, chY, chRx + 4, chRy + 4, 0, 0, Math.PI * 2);
    ctx.stroke();

    var magma = ctx.createRadialGradient(chX, chY, 8, chX, chY, chRx);
    magma.addColorStop(0, lerpColor("#ffe27a", "#ff4a12", 0.35 + act.vent * 0.5));
    magma.addColorStop(1, "#5a1208");
    ctx.fillStyle = magma;
    ctx.beginPath();
    ctx.ellipse(chX, chY, chRx, chRy, 0, 0, Math.PI * 2);
    ctx.fill();

    state.particles.glow.forEach(function (g) {
      var gx = chX + Math.cos(g.a + state.simTime * g.s * 0.4) * chRx * g.r * 0.75;
      var gy = chY + Math.sin(g.a + state.simTime * g.s * 0.4) * chRy * g.r * 0.7;
      ctx.fillStyle = "rgba(255, 210, 90, 0.35)";
      ctx.beginPath();
      ctx.arc(gx, gy, 3 + dim.dpr, 0, Math.PI * 2);
      ctx.fill();
    });

    var conduitW = lerp(6, 28, m.radN) * dim.dpr * 0.6;
    var ventY = peakY + h * 0.05;
    var conduitGrad = ctx.createLinearGradient(chX, ventY, chX, chY - chRy);
    conduitGrad.addColorStop(0, "#ffb040");
    conduitGrad.addColorStop(1, "#c43210");
    ctx.fillStyle = conduitGrad;
    ctx.globalAlpha = 0.35 + act.ascent * 0.65;
    ctx.beginPath();
    ctx.moveTo(chX - conduitW / 2, ventY);
    ctx.lineTo(chX + conduitW / 2, ventY);
    ctx.lineTo(chX + conduitW * 0.7, chY - chRy * 0.2);
    ctx.lineTo(chX - conduitW * 0.7, chY - chRy * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    var craterR = 18 + m.radN * 16;
    ctx.fillStyle = "#1a120e";
    ctx.beginPath();
    ctx.ellipse(chX, ventY, craterR, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    var originX = chX;
    var originY = ventY;
    state.particles.plume.forEach(function (p) {
      ctx.globalAlpha = clamp(p.life, 0, 0.7);
      ctx.fillStyle = p.kind === "ash" ? "#b8b4c0" : "#f0d8a8";
      ctx.beginPath();
      ctx.arc(originX + p.x * dim.dpr * 0.9, originY + p.y * dim.dpr * 0.55, 2.2 * dim.dpr, 0, Math.PI * 2);
      ctx.fill();
    });
    state.particles.lava.forEach(function (p) {
      ctx.globalAlpha = clamp(p.life, 0, 0.9);
      ctx.fillStyle = "#ff6a22";
      ctx.beginPath();
      ctx.arc(originX + p.x * dim.dpr * 0.7, originY + 8 + p.y * dim.dpr * 0.45, 2.6 * dim.dpr, 0, Math.PI * 2);
      ctx.fill();
    });
    state.particles.pf.forEach(function (p) {
      ctx.globalAlpha = clamp(p.life * 0.7, 0, 0.55);
      ctx.fillStyle = "#6a6570";
      ctx.beginPath();
      ctx.arc(originX + p.x * dim.dpr * 0.55, originY + 10 + p.y * dim.dpr * 0.4, 6 * dim.dpr, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    drawStaticPlume(ctx, originX, originY, act, o, dim);

    ctx.restore();

    ctx.fillStyle = "#d8cfc2";
    ctx.font = 11 * dim.dpr + "px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("마그마방 magma chamber", chX - 70 * dim.dpr, chY + chRy + 16 * dim.dpr);
    ctx.fillText("화도 conduit", chX + conduitW + 8, (ventY + chY) / 2);
    ctx.fillText("분화구 crater", chX + craterR + 6, ventY - 8);
    if (act.plume > 0.15) ctx.fillText("분연주 / 화산재 plume · ash", 16 * dim.dpr, 28 * dim.dpr);
    if (act.lava > 0.2) ctx.fillText("용암 lava", 16 * dim.dpr, h - 18 * dim.dpr);
    if (act.pf > 0.25) ctx.fillText("화쇄류 pyroclastic flow", w - 200 * dim.dpr, h * 0.55);
  }

  function drawStaticPlume(ctx, ox, oy, act, o, dim) {
    var windAng = ((state.input.windDirectionDeg - 90) * Math.PI) / 180;
    var tilt = Math.cos(windAng) * state.input.windSpeedMps * 1.4;
    var hgt = 40 + o.plumeHeightKm * 3.2;
    ctx.globalAlpha = 0.18 + act.plume * 0.35;
    ctx.fillStyle = o.eruptionStyle === "effusive" ? "#d8a060" : "#c4c0cc";
    ctx.beginPath();
    ctx.moveTo(ox - 8, oy);
    ctx.quadraticCurveTo(ox + tilt, oy - hgt * 0.6, ox + tilt * 1.4, oy - hgt * act.plume);
    ctx.quadraticCurveTo(ox + 40 + tilt, oy - hgt * 0.3, ox + 10, oy);
    ctx.fill();
    if (act.lava > 0.05) {
      ctx.globalAlpha = 0.35 + act.lava * 0.4;
      ctx.fillStyle = "#ff6a22";
      ctx.beginPath();
      ctx.moveTo(ox - 6, oy + 4);
      ctx.quadraticCurveTo(ox - 50, oy + 40, ox - 90 * act.lava, oy + 70);
      ctx.lineTo(ox - 70 * act.lava, oy + 76);
      ctx.quadraticCurveTo(ox - 20, oy + 30, ox + 4, oy + 6);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(ox + 6, oy + 4);
      ctx.quadraticCurveTo(ox + 55, oy + 42, ox + 95 * act.lava, oy + 72);
      ctx.lineTo(ox + 74 * act.lava, oy + 78);
      ctx.quadraticCurveTo(ox + 22, oy + 32, ox - 2, oy + 6);
      ctx.fill();
    }
    if (act.pf > 0.08) {
      ctx.globalAlpha = 0.22 + act.pf * 0.25;
      ctx.fillStyle = "#6a6570";
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.quadraticCurveTo(ox + 80, oy + 30, ox + 130 * act.pf, oy + 55);
      ctx.lineTo(ox + 40, oy + 20);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.quadraticCurveTo(ox - 80, oy + 30, ox - 130 * act.pf, oy + 55);
      ctx.lineTo(ox - 40, oy + 20);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function lerpColor(a, b, t) {
    function hex(h) {
      return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    }
    var A = hex(a);
    var B = hex(b);
    t = clamp(t, 0, 1);
    return (
      "rgb(" +
      Math.round(lerp(A[0], B[0], t)) +
      "," +
      Math.round(lerp(A[1], B[1], t)) +
      "," +
      Math.round(lerp(A[2], B[2], t)) +
      ")"
    );
  }

  function drawMap() {
    var ctx = mapCtx;
    var dim = fitCanvas(mapCanvas, ctx);
    var w = dim.w;
    var h = dim.h;
    var o = state.output;
    var m = o._meta;
    var act = activityAt(state.simTime, o.eruptionStyle);
    var rng = mulberry32(hashSeed(state.input.seed + 99));

    ctx.fillStyle = "#10140f";
    ctx.fillRect(0, 0, w, h);

    var cx = w * 0.46;
    var cy = h * 0.52;
    var maxKm = Math.max(20, o.ashfallRadiusKm * 1.15, o.lavaRunoutKm * 1.4, o.pyroclasticFlowKm * 1.5, 12);
    var scale = Math.min(w, h) * 0.42 / maxKm;

    for (var ring = 5; ring >= 1; ring--) {
      ctx.strokeStyle = "rgba(180,200,160," + (0.05 + ring * 0.03) + ")";
      ctx.beginPath();
      ctx.arc(cx, cy, (maxKm * ring) / 5 * scale, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(90,110,80,0.25)";
    for (var c = 0; c < 8; c++) {
      ctx.beginPath();
      var rr = (8 + c * 7) * scale;
      for (var a = 0; a <= 64; a++) {
        var ang = (a / 64) * Math.PI * 2;
        var jitter = 0.92 + rng() * 0.16;
        var px = cx + Math.cos(ang) * rr * jitter;
        var py = cy + Math.sin(ang) * rr * jitter;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    var windAng = ((state.input.windDirectionDeg - 90) * Math.PI) / 180;
    var windN = m.windN;
    var ashR = o.ashfallRadiusKm * scale * (0.35 + 0.65 * act.ash);
    if (ashR > 2) {
      ctx.save();
      ctx.translate(cx + Math.cos(windAng) * ashR * (0.25 + 0.55 * windN), cy + Math.sin(windAng) * ashR * (0.25 + 0.55 * windN));
      ctx.rotate(windAng);
      ctx.fillStyle = "rgba(168,164,180," + (0.16 + 0.22 * act.ash) + ")";
      ctx.beginPath();
      ctx.ellipse(0, 0, ashR * (1 + 1.1 * windN), ashR * (0.72 - 0.32 * windN), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    var pfR = o.pyroclasticFlowKm * scale * (0.4 + 0.6 * act.pf);
    if (pfR > 1) {
      ctx.fillStyle = "rgba(90,70,70," + (0.28 + 0.25 * act.pf) + ")";
      for (var f = 0; f < 5; f++) {
        var fang = (-0.6 + f * 0.3) + (hashSeed(state.input.seed + f) % 100) / 220;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, pfR * (0.75 + (f % 2) * 0.2), fang - 0.18, fang + 0.18);
        ctx.closePath();
        ctx.fill();
      }
    }

    var lavaR = o.lavaRunoutKm * scale * (0.35 + 0.65 * act.lava);
    if (lavaR > 1) {
      ctx.fillStyle = "rgba(220,70,24," + (0.3 + 0.3 * act.lava) + ")";
      var lobes = o.eruptionStyle === "explosive" ? 2 : 4;
      for (var L = 0; L < lobes; L++) {
        var lang = 0.4 + L * ((Math.PI * 1.4) / lobes) + (state.input.seed % 7) * 0.05;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.ellipse(
          cx + Math.cos(lang) * lavaR * 0.45,
          cy + Math.sin(lang) * lavaR * 0.45,
          lavaR * 0.55,
          lavaR * 0.22,
          lang,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }

    ctx.fillStyle = "#d8d2c6";
    ctx.beginPath();
    ctx.arc(cx, cy, 5 + m.volN * 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff5a20";
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#79c3d8";
    ctx.fillStyle = "#79c3d8";
    ctx.lineWidth = 2;
    var ax = cx + 70 * dim.dpr;
    var ay = 36 * dim.dpr;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + Math.cos(windAng) * 36 * dim.dpr, ay + Math.sin(windAng) * 36 * dim.dpr);
    ctx.stroke();
    ctx.font = 11 * dim.dpr + "px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(
      "풍하 " + Math.round(state.input.windDirectionDeg) + "° · " + state.input.windSpeedMps.toFixed(0) + " m/s",
      16 * dim.dpr,
      28 * dim.dpr
    );
    ctx.fillStyle = "#efe8dc";
    ctx.fillText("N", cx - 5 * dim.dpr, 22 * dim.dpr);
    ctx.beginPath();
    ctx.moveTo(cx, 26 * dim.dpr);
    ctx.lineTo(cx - 4 * dim.dpr, 34 * dim.dpr);
    ctx.lineTo(cx + 4 * dim.dpr, 34 * dim.dpr);
    ctx.closePath();
    ctx.fill();

    var barKm = maxKm >= 80 ? 50 : maxKm >= 30 ? 20 : 10;
    var barPx = barKm * scale;
    ctx.strokeStyle = "#efe8dc";
    ctx.fillStyle = "#efe8dc";
    ctx.beginPath();
    ctx.moveTo(16 * dim.dpr, h - 22 * dim.dpr);
    ctx.lineTo(16 * dim.dpr + barPx, h - 22 * dim.dpr);
    ctx.stroke();
    ctx.fillText(barKm + " km", 16 * dim.dpr, h - 8 * dim.dpr);

    drawLegend(ctx, w, h, dim);
  }

  function drawLegend(ctx, w, h, dim) {
    var x = w - 168 * dim.dpr;
    var y = 16 * dim.dpr;
    ctx.fillStyle = "rgba(12,14,16,0.78)";
    ctx.fillRect(x - 10, y - 8, 168 * dim.dpr, 92 * dim.dpr);
    ctx.font = 11 * dim.dpr + "px ui-sans-serif, system-ui, sans-serif";
    var items = [
      ["#b8b4c4", "화산재 분산 ash (km)"],
      ["#dc4618", "용암 도달 lava (km)"],
      ["#6a504c", "화쇄류 PF (km)"],
      ["#d8d2c6", "화구 vent"]
    ];
    items.forEach(function (it, i) {
      ctx.fillStyle = it[0];
      ctx.fillRect(x, y + i * 18 * dim.dpr, 12 * dim.dpr, 8 * dim.dpr);
      ctx.fillStyle = "#d8d2c6";
      ctx.fillText(it[1], x + 18 * dim.dpr, y + 8 * dim.dpr + i * 18 * dim.dpr);
    });
  }

  function paintCompare() {
    var root = document.getElementById("ab-chart");
    var hint = document.getElementById("compare-hint");
    if (!state.snapshot) {
      root.innerHTML = '<p class="empty">아직 스냅샷이 없습니다. Snapshot A to compare.</p>';
      hint.textContent = "현재 상태를 A로 고정한 뒤 입력을 바꿔 B와 비교합니다.";
      return;
    }
    var a = state.snapshot;
    var b = state.output;
    var rows = [
      { key: "veiEstimate", label: "VEI", max: 8 },
      { key: "plumeHeightKm", label: "분연주 km", max: 50 },
      { key: "lavaRunoutKm", label: "용암 km", max: 180 },
      { key: "pyroclasticFlowKm", label: "화쇄류 km", max: 80 },
      { key: "ashfallRadiusKm", label: "화산재 km", max: 420 },
      { key: "hazardScore", label: "위험 /100", max: 100 },
      { key: "gasPressureMPa", label: "가스 MPa", max: 280 }
    ];
    var html =
      '<div class="legend-ab"><span><i class="swatch a"></i>A 스냅샷</span><span><i class="swatch b"></i>B 현재</span></div>';
    html +=
      "<p class='hint'>A " +
      fmtStyle(a.eruptionStyle) +
      " · B " +
      fmtStyle(b.eruptionStyle) +
      "</p>";
    rows.forEach(function (row) {
      var va = a[row.key];
      var vb = b[row.key];
      html +=
        '<div class="ab-row"><span>' +
        row.label +
        '</span><div class="bars"><div class="bar a"><i style="width:' +
        (100 * va) / row.max +
        '%"></i></div><div class="bar b"><i style="width:' +
        (100 * vb) / row.max +
        '%"></i></div></div><span class="ab-vals">' +
        (typeof va === "number" ? va.toFixed(va >= 10 ? 0 : 1) : va) +
        " / " +
        (typeof vb === "number" ? vb.toFixed(vb >= 10 ? 0 : 1) : vb) +
        "</span></div>";
    });
    root.innerHTML = html;
    hint.textContent = "A는 고정된 스냅샷, B는 현재 콘솔 상태입니다.";
  }

  function exportJson() {
    var payload = {
      app: "Volcano Dynamics Lab",
      educationalOnly: true,
      timeS: state.simTime,
      phase: state.phase,
      input: state.input,
      output: {
        viscosityPaS: state.output.viscosityPaS,
        gasPressureMPa: state.output.gasPressureMPa,
        eruptionStyle: state.output.eruptionStyle,
        veiEstimate: state.output.veiEstimate,
        plumeHeightKm: state.output.plumeHeightKm,
        lavaRunoutKm: state.output.lavaRunoutKm,
        pyroclasticFlowKm: state.output.pyroclasticFlowKm,
        ashfallRadiusKm: state.output.ashfallRadiusKm,
        hazardScore: state.output.hazardScore,
        explanations: state.output.explanations
      },
      snapshotA: state.snapshot
        ? {
            input: {
              silicaPct: state.snapshot.silicaPct,
              temperatureC: state.snapshot.temperatureC,
              waterWtPct: state.snapshot.waterWtPct,
              chamberPressureMPa: state.snapshot.chamberPressureMPa,
              ventRadiusM: state.snapshot.ventRadiusM,
              magmaVolumeKm3: state.snapshot.magmaVolumeKm3,
              windSpeedMps: state.snapshot.windSpeedMps,
              windDirectionDeg: state.snapshot.windDirectionDeg,
              seed: state.snapshot.seed
            },
            output: {
              viscosityPaS: state.snapshot.viscosityPaS,
              gasPressureMPa: state.snapshot.gasPressureMPa,
              eruptionStyle: state.snapshot.eruptionStyle,
              veiEstimate: state.snapshot.veiEstimate,
              plumeHeightKm: state.snapshot.plumeHeightKm,
              lavaRunoutKm: state.snapshot.lavaRunoutKm,
              pyroclasticFlowKm: state.snapshot.pyroclasticFlowKm,
              ashfallRadiusKm: state.snapshot.ashfallRadiusKm,
              hazardScore: state.snapshot.hazardScore
            }
          }
        : null
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "volcano-dynamics-lab.json";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 0);
  }

  function bind() {
    document.querySelectorAll("[data-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyPreset(btn.getAttribute("data-preset"));
      });
    });
    document.getElementById("btn-toggle").addEventListener("click", function () {
      setRunning(!state.running);
    });
    document.getElementById("btn-step").addEventListener("click", stepSim);
    document.getElementById("btn-reset").addEventListener("click", resetSim);
    document.getElementById("speed").addEventListener("input", function (e) {
      state.speed = Number(e.target.value);
      document.getElementById("speed-out").textContent = "×" + state.speed.toFixed(2).replace(/0$/, "");
    });
    document.getElementById("btn-snap").addEventListener("click", function () {
      state.snapshot = Object.assign({}, state.output);
      paintCompare();
    });
    document.getElementById("btn-clear-ab").addEventListener("click", function () {
      state.snapshot = null;
      paintCompare();
    });
    document.getElementById("btn-export").addEventListener("click", exportJson);

    document.addEventListener("keydown", function (e) {
      var tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON" || tag === "SELECT" || (e.target && e.target.isContentEditable)) return;
      if (e.code === "Space") {
        e.preventDefault();
        setRunning(!state.running);
      } else if (e.key === ".") {
        stepSim();
      } else if (e.key === "r" || e.key === "R") {
        resetSim();
      }
    });

    window.addEventListener("resize", drawAll);
    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    function syncMotion() {
      state.reduceMotion = mq.matches;
      if (state.reduceMotion) {
        state.particles.plume = [];
        state.particles.lava = [];
        state.particles.ash = [];
        state.particles.pf = [];
      }
      drawAll();
    }
    if (mq.addEventListener) mq.addEventListener("change", syncMotion);
    else if (mq.addListener) mq.addListener(syncMotion);
    syncMotion();
  }

  function init() {
    buildSliders();
    buildReadouts();
    seedParticles(true);
    recompute();
    paintControls();
    bind();
    drawAll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
