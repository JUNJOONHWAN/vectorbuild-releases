/* Airport Ground Operations Twin — self-contained pedagogical model + UI */
(function (global) {
  "use strict";

  var DEFAULTS = {
    arrivalsPerHour: 22,
    departuresPerHour: 22,
    visibilityKm: 10,
    windSpeedKts: 8,
    runwayCapacityPerHour: 42,
    gateCount: 18,
    groundCrews: 14,
    turnaroundEfficiencyPct: 80,
    disruptionLevel: 0.08,
    seed: 42
  };

  var PRESETS = {
    normal: {
      arrivalsPerHour: 22,
      departuresPerHour: 22,
      visibilityKm: 10,
      windSpeedKts: 8,
      runwayCapacityPerHour: 42,
      gateCount: 18,
      groundCrews: 14,
      turnaroundEfficiencyPct: 80,
      disruptionLevel: 0.08,
      seed: 42
    },
    fog: {
      arrivalsPerHour: 18,
      departuresPerHour: 18,
      visibilityKm: 0.6,
      windSpeedKts: 4,
      runwayCapacityPerHour: 42,
      gateCount: 18,
      groundCrews: 14,
      turnaroundEfficiencyPct: 80,
      disruptionLevel: 0.28,
      seed: 42
    },
    storm: {
      arrivalsPerHour: 16,
      departuresPerHour: 16,
      visibilityKm: 2.5,
      windSpeedKts: 38,
      runwayCapacityPerHour: 36,
      gateCount: 18,
      groundCrews: 16,
      turnaroundEfficiencyPct: 72,
      disruptionLevel: 0.62,
      seed: 42
    },
    peak: {
      arrivalsPerHour: 36,
      departuresPerHour: 34,
      visibilityKm: 9,
      windSpeedKts: 12,
      runwayCapacityPerHour: 40,
      gateCount: 20,
      groundCrews: 18,
      turnaroundEfficiencyPct: 84,
      disruptionLevel: 0.18,
      seed: 7
    }
  };

  function finite(n, fallback) {
    return typeof n === "number" && isFinite(n) ? n : fallback;
  }

  function num(v, fallback) {
    var n = typeof v === "number" ? v : parseFloat(v);
    return finite(n, fallback);
  }

  function clamp(v, lo, hi) {
    if (!isFinite(v)) return lo;
    if (v < lo) return lo;
    if (v > hi) return hi;
    return v;
  }

  function round(v, d) {
    var p = d === 0 ? 1 : Math.pow(10, d);
    return Math.round(v * p) / p;
  }

  function copy(obj) {
    var o = {};
    for (var k in obj) if (Object.prototype.hasOwnProperty.call(obj, k)) o[k] = obj[k];
    return o;
  }

  function sanitize(input) {
    var x = input && typeof input === "object" ? input : {};
    var seedRaw = num(x.seed, DEFAULTS.seed);
    seedRaw = Math.floor(seedRaw);
    if (!isFinite(seedRaw)) seedRaw = DEFAULTS.seed;
    if (seedRaw < 0) seedRaw = (seedRaw >>> 0);
    return {
      arrivalsPerHour: clamp(num(x.arrivalsPerHour, DEFAULTS.arrivalsPerHour), 0, 80),
      departuresPerHour: clamp(num(x.departuresPerHour, DEFAULTS.departuresPerHour), 0, 80),
      visibilityKm: clamp(num(x.visibilityKm, DEFAULTS.visibilityKm), 0.1, 20),
      windSpeedKts: clamp(num(x.windSpeedKts, DEFAULTS.windSpeedKts), 0, 60),
      runwayCapacityPerHour: clamp(num(x.runwayCapacityPerHour, DEFAULTS.runwayCapacityPerHour), 4, 80),
      gateCount: clamp(Math.round(num(x.gateCount, DEFAULTS.gateCount)), 4, 48),
      groundCrews: clamp(Math.round(num(x.groundCrews, DEFAULTS.groundCrews)), 2, 40),
      turnaroundEfficiencyPct: clamp(num(x.turnaroundEfficiencyPct, DEFAULTS.turnaroundEfficiencyPct), 30, 100),
      disruptionLevel: clamp(num(x.disruptionLevel, DEFAULTS.disruptionLevel), 0, 1),
      seed: seedRaw >>> 0
    };
  }

  function visNorm(visibilityKm) {
    return clamp((visibilityKm - 0.1) / 9.9, 0, 1);
  }

  function windPen(windSpeedKts) {
    return clamp((windSpeedKts - 12) / 38, 0, 1);
  }

  function simulate(raw) {
    var p = sanitize(raw);
    var vis = visNorm(p.visibilityKm);
    var invVis = 1 - vis;
    var wp = windPen(p.windSpeedKts);
    var dmd = p.arrivalsPerHour + p.departuresPerHour;
    var dis = p.disruptionLevel;

    var visCapMul = 0.5 + 0.5 * vis;
    var windCapMul = 1 - 0.22 * wp;
    var disCapMul = 1 - 0.35 * dis;
    var effectiveRw = p.runwayCapacityPerHour * visCapMul * windCapMul * disCapMul;

    var crewRatio = p.groundCrews / Math.max(1, p.gateCount * 0.55);
    var crewMul = clamp(0.55 + 0.45 * clamp(crewRatio, 0, 1.6), 0.55, 1.2);
    var effMul = 0.65 + 0.35 * (p.turnaroundEfficiencyPct / 100);

    var turnaround = (42 + 18 * dis + 8 * invVis + 4 * wp) / (crewMul * effMul);
    turnaround = clamp(turnaround, 15, 120);

    var gateHourly = p.gateCount * (60 / turnaround);
    var throughput = Math.min(dmd, effectiveRw, gateHourly);
    throughput = clamp(throughput, 0, 160);

    var demandPressure = clamp(dmd / Math.max(8, p.runwayCapacityPerHour * (0.7 + 0.3 * vis)), 0, 2.5);
    var gatePressure = p.gateCount < dmd / 2.2 ? 1 : clamp((dmd * turnaround) / (60 * p.gateCount) - 0.7, 0, 1);

    var taxi = 5.5 + 11 * invVis + 7 * clamp(demandPressure - 0.6, 0, 2) + 9 * dis + 3.5 * wp + 2.4 * gatePressure;
    taxi = clamp(taxi, 0, 60);

    var crewShortage = clamp(1 - crewRatio, 0, 1);
    var conflict = 0.05 + 0.32 * invVis + 0.1 * clamp(demandPressure - 0.5, 0, 2) + 0.28 * dis + 0.1 * wp + 0.12 * crewShortage;
    conflict = clamp(conflict, 0, 1);

    var occupied = Math.min(p.gateCount, (p.arrivalsPerHour * turnaround) / 60);
    var gateUtil = clamp(100 * occupied / p.gateCount, 0, 100);

    var missed = dmd * (0.012 + 0.045 * dis + 0.028 * invVis + 0.016 * clamp((taxi - 5.5) / 20, 0, 2));
    missed = clamp(round(missed, 0), 0, 200);

    var emissions = 18 + throughput * 0.32 + taxi * 1.35 + invVis * 12 + dis * 15 + wp * 6;
    emissions = clamp(emissions, 0, 100);

    var recovery = 6 + 85 * dis + 14 * invVis + 8 * wp + 5 * clamp(demandPressure - 1, 0, 2) - 0.35 * p.groundCrews;
    recovery = clamp(recovery, 0, 180);

    var status = "nominal";
    if (conflict > 0.22 || dis > 0.18 || invVis > 0.45 || taxi > 12) status = "watch";
    if (conflict > 0.42 || dis > 0.42 || taxi > 18 || throughput < dmd * 0.62) status = "disrupted";
    if (conflict > 0.68 || dis > 0.72 || throughput < dmd * 0.42) status = "critical";

    var explanations = buildExplanations(p, {
      vis: vis,
      invVis: invVis,
      wp: wp,
      throughput: throughput,
      taxi: taxi,
      turnaround: turnaround,
      conflict: conflict,
      recovery: recovery,
      demand: dmd,
      effectiveRw: effectiveRw
    });

    return {
      throughputPerHour: round(throughput, 2),
      avgTaxiDelayMin: round(taxi, 2),
      avgTurnaroundMin: round(turnaround, 2),
      gateUtilizationPct: round(gateUtil, 2),
      conflictRisk: round(conflict, 3),
      missedConnections: missed,
      emissionsIndex: round(emissions, 2),
      recoveryMinutes: round(recovery, 1),
      status: status,
      explanations: explanations
    };
  }

  function buildExplanations(p, m) {
    var out = [];
    out.push(
      "시정 " + p.visibilityKm.toFixed(1) + " km → 유도 가시거리 계수 " +
      (0.5 + 0.5 * m.vis).toFixed(2) + ". 시정이 낮을수록 유도 지연과 상충 위험이 줄지 않습니다. " +
      "(Visibility scales taxi delay and conflict risk monotonically.)"
    );
    out.push(
      "활주로 명목 용량 " + p.runwayCapacityPerHour + "/h, 실효 " + m.effectiveRw.toFixed(1) +
      "/h (시정·바람·교란). 수요 " + m.demand.toFixed(0) +
      "/h. 용량을 낮추면 처리량은 늘지 않습니다. (Throughput is min of demand, runway, gates.)"
    );
    out.push(
      "조업 " + p.groundCrews + "팀 · 효율 " + p.turnaroundEfficiencyPct +
      "% → 평균 턴어라운드 " + m.turnaround.toFixed(1) +
      "분. 인력·효율을 올리면 턴어라운드는 나빠지지 않습니다."
    );
    out.push(
      "교란 " + p.disruptionLevel.toFixed(2) + " → 유도 지연 " + m.taxi.toFixed(1) +
      "분, 상충 " + m.conflict.toFixed(3) + ", 회복 " + m.recovery.toFixed(1) +
      "분. 교란을 키우면 이 세 지표는 개선되지 않습니다."
    );
    if (m.invVis > 0.35) {
      out.push("저시정이 활주로 점유시간을 늘리고 유도로 속도를 낮춥니다. 실제 CAT II/III 운영과 분리 기준은 모사하지 않습니다.");
    }
    if (m.wp > 0.2) {
      out.push("강풍이 이착륙 처리율을 깎고 유도 안정성을 낮춥니다. 측풍 성분·윈드시어는 입력에 없습니다.");
    }
    if (p.arrivalsPerHour + p.departuresPerHour > p.runwayCapacityPerHour) {
      out.push("수요가 명목 활주로 용량을 넘습니다. 대기·유도 지연이 누적되는 병목으로 해석하십시오.");
    }
    out.push(
      "시드 " + p.seed + "는 시각 스케줄만 바꿉니다. KPI 식은 시드와 무관하며 같은 입력은 항상 같은 숫자를 반환합니다."
    );
    out.push(
      "한계: 실제 관제·안전·운항통제 도구가 아닙니다. A-SMGCS, 제동상태, 승객 연결 PNR, 인증 배출량을 사용하지 않습니다."
    );
    return out;
  }

  var AirportTwin = {
    simulate: simulate,
    get defaults() {
      return copy(DEFAULTS);
    },
    get presets() {
      return {
        normal: copy(PRESETS.normal),
        fog: copy(PRESETS.fog),
        storm: copy(PRESETS.storm),
        peak: copy(PRESETS.peak)
      };
    }
  };
  global.AirportTwin = AirportTwin;

  /* ---------- UI / live twin (not used by simulate) ---------- */

  var I18N = {
    ko: {
      title: "공항 지상조업 디지털 트윈",
      tagline: "Airport Ground Operations Twin · 교육용 모형",
      start: "시작",
      pause: "일시정지",
      step: "1분",
      reset: "초기화",
      speed: "배속",
      surface: "공항 표면",
      surfaceSub: "활주로 · 유도로 · 주기장 · 조업 차량",
      legend: "범례",
      incidents: "사건 주입",
      incRw: "활주로 폐쇄",
      incGt: "게이트 장애",
      incVeh: "지상차량 상충",
      kpi: "실시간 KPI",
      controls: "운영 변수",
      board: "운항 · 턴어라운드 보드",
      search: "콜사인 검색",
      tools: "스냅샷 · 타임라인 · 저장",
      ab: "A/B 비교",
      snapA: "스냅샷 A",
      snapB: "스냅샷 B",
      snapClear: "비교 지우기",
      timeline: "사건 타임라인",
      io: "내보내기 · 로컬 저장",
      exp: "JSON 내보내기",
      save: "로컬 저장",
      restore: "불러오기",
      ioNote: "브라우저 localStorage에만 저장됩니다. 네트워크로 전송되지 않습니다.",
      explain: "인과 설명 · 모형 한계",
      disclaimer:
        "이 화면은 교육용 결정론 모형입니다. 실제 관제, 안전관리, 운항통제, 지상조업 의사결정 도구가 아닙니다. 활주로 용량·시정·조업 인력 관계는 단순화된 단조성 규칙으로 계산되며, 기상레이더·A-SMGCS·항공사 스케줄·승객 연결 실측을 사용하지 않습니다.",
      foot: "Airport Ground Operations Twin · 정적 오프라인 PWA · 외부 요청 없음",
      call: "콜사인",
      st: "상태",
      gt: "게이트",
      eta: "ETA",
      etd: "ETD",
      delay: "지연 원인",
      prog: "진행",
      presets: { normal: "정상", fog: "안개", storm: "뇌우", peak: "피크 뱅크" },
      params: {
        arrivalsPerHour: "도착 /시간",
        departuresPerHour: "출발 /시간",
        visibilityKm: "시정 (km)",
        windSpeedKts: "풍속 (kt)",
        runwayCapacityPerHour: "활주로 용량 /시간",
        gateCount: "게이트 수",
        groundCrews: "지상 조업팀",
        turnaroundEfficiencyPct: "턴어라운드 효율 %",
        disruptionLevel: "교란 수준",
        seed: "결정론 시드"
      },
      kpis: {
        throughputPerHour: { l: "처리량", u: "회/h" },
        avgTaxiDelayMin: { l: "평균 유도 지연", u: "min" },
        avgTurnaroundMin: { l: "평균 턴어라운드", u: "min" },
        gateUtilizationPct: { l: "게이트 점유", u: "%" },
        conflictRisk: { l: "상충 위험", u: "0–1" },
        missedConnections: { l: "놓친 연결", u: "건/h" },
        emissionsIndex: { l: "배출 지수", u: "idx" },
        recoveryMinutes: { l: "회복 시간", u: "min" }
      },
      status: { nominal: "안정", watch: "주의", disrupted: "장애", critical: "심각" },
      phase: {
        approach: "접근",
        landing: "착륙",
        taxi_in: "유도(진입)",
        gate: "주기",
        pushback: "푸시백",
        taxi_out: "유도(출발)",
        takeoff: "이륙",
        airborne: "공중",
        hold: "대기"
      },
      legendItems: {
        legAircraft: "항공기",
        legTug: "토잉카",
        legFuel: "급유",
        legBag: "수하물",
        legCat: "케이터링",
        legIce: "제빙",
        legRw: "활주로",
        legTx: "유도로",
        legGt: "게이트",
        legCf: "상충 경고"
      },
      canvasDesc: "두 개의 평행 활주로, 유도로, 게이트, 항공기와 지상조업 차량이 움직이는 교육용 공항 평면도입니다.",
      delayCause: {
        none: "없음",
        weather: "기상",
        congestion: "유도로 혼잡",
        crew: "조업 지연",
        runway: "활주로 용량",
        connection: "접속",
        wind: "강풍",
        incident: "주입 사건"
      },
      saved: "로컬에 저장했습니다.",
      restored: "저장본을 불러왔습니다.",
      noSave: "저장된 상태가 없습니다.",
      snapStored: "스냅샷을 저장했습니다.",
      emptyAb: "스냅샷 A와 B를 저장하면 비교됩니다.",
      metric: "지표",
      wx: function (vis, wind) {
        return "시정 " + vis.toFixed(1) + " km · 풍속 " + Math.round(wind) + " kt";
      }
    },
    en: {
      title: "Airport Ground Operations Twin",
      tagline: "Pedagogical surface + turnaround model · not operational tooling",
      start: "Start",
      pause: "Pause",
      step: "Step 1m",
      reset: "Reset",
      speed: "Speed",
      surface: "Airport surface",
      surfaceSub: "Runways · taxiways · gates · ground vehicles",
      legend: "Legend",
      incidents: "Inject incident",
      incRw: "Runway closure",
      incGt: "Gate outage",
      incVeh: "Vehicle conflict",
      kpi: "Live KPIs",
      controls: "Levers",
      board: "Flight · turnaround board",
      search: "Search callsign",
      tools: "Snapshots · timeline · save",
      ab: "A/B compare",
      snapA: "Snapshot A",
      snapB: "Snapshot B",
      snapClear: "Clear compare",
      timeline: "Event timeline",
      io: "Export · local save",
      exp: "Export JSON",
      save: "Save locally",
      restore: "Restore",
      ioNote: "Stored only in this browser’s localStorage. Nothing is uploaded.",
      explain: "Causal notes · model limits",
      disclaimer:
        "This is a pedagogical deterministic model, not ATC, SMS, OCC, or ground-handling decision support. Capacity, visibility and crew effects are monotonic classroom rules. No weather radar, A-SMGCS, airline schedules, or true passenger connections.",
      foot: "Airport Ground Operations Twin · static offline PWA · no external requests",
      call: "Callsign",
      st: "Status",
      gt: "Gate",
      eta: "ETA",
      etd: "ETD",
      delay: "Delay cause",
      prog: "Progress",
      presets: { normal: "Normal", fog: "Fog", storm: "Storm", peak: "Peak bank" },
      params: {
        arrivalsPerHour: "Arrivals / hour",
        departuresPerHour: "Departures / hour",
        visibilityKm: "Visibility (km)",
        windSpeedKts: "Wind (kt)",
        runwayCapacityPerHour: "Runway capacity / hour",
        gateCount: "Gate count",
        groundCrews: "Ground crews",
        turnaroundEfficiencyPct: "Turnaround efficiency %",
        disruptionLevel: "Disruption level",
        seed: "Deterministic seed"
      },
      kpis: {
        throughputPerHour: { l: "Throughput", u: "/h" },
        avgTaxiDelayMin: { l: "Avg taxi delay", u: "min" },
        avgTurnaroundMin: { l: "Avg turnaround", u: "min" },
        gateUtilizationPct: { l: "Gate utilization", u: "%" },
        conflictRisk: { l: "Conflict risk", u: "0–1" },
        missedConnections: { l: "Missed connections", u: "/h" },
        emissionsIndex: { l: "Emissions index", u: "idx" },
        recoveryMinutes: { l: "Recovery time", u: "min" }
      },
      status: { nominal: "Nominal", watch: "Watch", disrupted: "Disrupted", critical: "Critical" },
      phase: {
        approach: "Approach",
        landing: "Landing",
        taxi_in: "Taxi-in",
        gate: "On-block",
        pushback: "Pushback",
        taxi_out: "Taxi-out",
        takeoff: "Takeoff",
        airborne: "Airborne",
        hold: "Hold"
      },
      legendItems: {
        legAircraft: "Aircraft",
        legTug: "Tug",
        legFuel: "Fuel",
        legBag: "Baggage",
        legCat: "Catering",
        legIce: "Deice",
        legRw: "Runway",
        legTx: "Taxiway",
        legGt: "Gate",
        legCf: "Conflict"
      },
      canvasDesc: "Pedagogical plan view of two parallel runways, taxiways, gates, aircraft and ground-service vehicles.",
      delayCause: {
        none: "None",
        weather: "Weather",
        congestion: "Taxi congestion",
        crew: "Ground delay",
        runway: "Runway capacity",
        connection: "Connection",
        wind: "Wind",
        incident: "Injected incident"
      },
      saved: "Saved locally.",
      restored: "State restored.",
      noSave: "No saved state.",
      snapStored: "Snapshot stored.",
      emptyAb: "Store snapshots A and B to compare.",
      metric: "Metric",
      wx: function (vis, wind) {
        return "VIS " + vis.toFixed(1) + " km · wind " + Math.round(wind) + " kt";
      }
    }
  };

  var PARAM_META = [
    { key: "arrivalsPerHour", min: 0, max: 80, step: 1 },
    { key: "departuresPerHour", min: 0, max: 80, step: 1 },
    { key: "visibilityKm", min: 0.1, max: 20, step: 0.1 },
    { key: "windSpeedKts", min: 0, max: 60, step: 1 },
    { key: "runwayCapacityPerHour", min: 4, max: 80, step: 1 },
    { key: "gateCount", min: 4, max: 48, step: 1 },
    { key: "groundCrews", min: 2, max: 40, step: 1 },
    { key: "turnaroundEfficiencyPct", min: 30, max: 100, step: 1 },
    { key: "disruptionLevel", min: 0, max: 1, step: 0.01 },
    { key: "seed", min: 0, max: 99999, step: 1 }
  ];

  var KPI_KEYS = [
    "throughputPerHour",
    "avgTaxiDelayMin",
    "avgTurnaroundMin",
    "gateUtilizationPct",
    "conflictRisk",
    "missedConnections",
    "emissionsIndex",
    "recoveryMinutes"
  ];

  var CARRIERS = ["KE", "OZ", "7C", "LJ", "TW", "RS", "ZE", "BX", "NH", "UA", "CX", "SQ", "QF", "LH"];
  var STORE_KEY = "ago-twin-v1";

  function mulberry32(a) {
    var t = a >>> 0;
    return function () {
      t += 0x6d2b79f5;
      var x = Math.imul(t ^ (t >>> 15), 1 | t);
      x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length) % arr.length];
  }

  function callsign(rng) {
    return pick(rng, CARRIERS) + String(100 + Math.floor(rng() * 890));
  }

  var S = {
    lang: "ko",
    params: copy(DEFAULTS),
    incidents: { runway: false, gate: false, vehicle: false },
    running: false,
    speed: 1,
    timeMin: 0,
    lastTs: 0,
    raf: 0,
    flights: [],
    vehicles: [],
    events: [],
    conflicts: [],
    snaps: { a: null, b: null },
    selected: "",
    query: "",
    reduced: false,
    layout: null,
    rainPhase: 0
  };

  function t() {
    return I18N[S.lang] || I18N.ko;
  }

  function liveParams() {
    var p = sanitize(S.params);
    if (S.incidents.runway) p.runwayCapacityPerHour = clamp(p.runwayCapacityPerHour * 0.52, 4, 80);
    if (S.incidents.gate) p.gateCount = clamp(p.gateCount - 3, 4, 48);
    if (S.incidents.vehicle) p.disruptionLevel = clamp(p.disruptionLevel + 0.22, 0, 1);
    return p;
  }

  function liveKpis() {
    return simulate(liveParams());
  }

  function addEvent(kind, ko, en) {
    S.events.unshift({ t: S.timeMin, kind: kind, ko: ko, en: en });
    if (S.events.length > 48) S.events.length = 48;
  }

  function gateName(i) {
    var letter = i < 12 ? "A" : "B";
    var n = i < 12 ? i + 1 : i - 11;
    return letter + n;
  }

  function buildLayout(w, h, gateCount) {
    var L = {
      w: w,
      h: h,
      pad: 16,
      terminal: { x: w * 0.07, y: h * 0.045, w: w * 0.72, h: h * 0.13 },
      tower: { x: w * 0.84, y: h * 0.05, w: w * 0.028, h: h * 0.12 },
      rw: [
        { id: "15L/33R", y: h * 0.56, x1: w * 0.05, x2: w * 0.95, closed: false },
        { id: "15R/33L", y: h * 0.76, x1: w * 0.05, x2: w * 0.95, closed: S.incidents.runway }
      ],
      taxiA: h * 0.42,
      taxiB: h * 0.48,
      taxiSouth: h * 0.66,
      taxiBot: h * 0.86,
      gates: [],
      exits: []
    };
    var n = gateCount;
    var gx0 = w * 0.1;
    var gx1 = w * 0.76;
    for (var i = 0; i < n; i++) {
      var x = gx0 + (gx1 - gx0) * (n === 1 ? 0.5 : i / (n - 1));
      L.gates.push({
        id: gateName(i),
        x: x,
        y: h * 0.205,
        out: S.incidents.gate && i >= n - 3
      });
    }
    var xs = [0.18, 0.34, 0.5, 0.66, 0.82];
    for (var e = 0; e < xs.length; e++) L.exits.push(w * xs[e]);
    return L;
  }

  function delayCauseFor(p, rng) {
    if (S.incidents.runway || S.incidents.gate || S.incidents.vehicle) return "incident";
    if (p.visibilityKm < 2) return "weather";
    if (p.windSpeedKts > 28) return "wind";
    if (p.disruptionLevel > 0.4) return "crew";
    if (p.arrivalsPerHour + p.departuresPerHour > p.runwayCapacityPerHour * 0.9) return "runway";
    if (rng() < 0.12) return "congestion";
    if (rng() < 0.08) return "connection";
    return "none";
  }

  function spawnFlights(p) {
    var rng = mulberry32(p.seed + 901);
    var flights = [];
    var nArr = clamp(Math.round(p.arrivalsPerHour * 1.35), 6, 36);
    var nDep = clamp(Math.round(p.departuresPerHour * 1.25), 5, 32);
    var i;
    var kpis = simulate(p);
    var ta = kpis.avgTurnaroundMin;
    var arrInt = 60 / Math.max(0.4, p.arrivalsPerHour);
    var depInt = 60 / Math.max(0.4, p.departuresPerHour);
    for (i = 0; i < nArr; i++) {
      var eta = -26 + i * arrInt + rng() * arrInt * 0.25;
      var g = S.layout.gates[i % S.layout.gates.length];
      while (g && g.out) g = S.layout.gates[(i + 3) % S.layout.gates.length];
      flights.push(makeFlight("A" + i, callsign(rng), "arr", g, eta, eta + ta, p, rng, kpis));
    }
    for (i = 0; i < nDep; i++) {
      var etd = -14 + i * depInt + rng() * depInt * 0.25;
      var g2 = S.layout.gates[(i * 2 + 1) % S.layout.gates.length];
      while (g2 && g2.out) g2 = S.layout.gates[(i * 2 + 4) % S.layout.gates.length];
      flights.push(makeFlight("D" + i, callsign(rng), "dep", g2, etd - ta, etd, p, rng, kpis));
    }
    return flights;
  }

  function makeFlight(id, cs, kind, gate, eta, etd, p, rng, kpis) {
    var rwIndex = rng() < 0.55 ? 0 : 1;
    return {
      id: id,
      callsign: cs,
      kind: kind,
      gate: gate ? gate.id : "A1",
      gx: gate ? gate.x : 100,
      gy: gate ? gate.y : 80,
      rw: rwIndex,
      eta: eta,
      etd: etd,
      phase: "approach",
      x: 0,
      y: 0,
      hdg: 0,
      progress: 0,
      pathT: 0,
      path: [],
      delay: delayCauseFor(p, rng),
      delayMin: kpis.avgTaxiDelayMin * (0.4 + rng() * 0.8),
      turnLeft: kpis.avgTurnaroundMin,
      occ: false,
      hot: false
    };
  }

  function pathArrive(f, L) {
    var rw = L.rw[f.rw] || L.rw[0];
    var exit = nearest(L.exits, f.gx);
    return [
      { x: L.w * 0.04, y: rw.y - 20, s: 2.6, ph: "approach" },
      { x: rw.x1 + 50, y: rw.y, s: 2.2, ph: "landing" },
      { x: exit, y: rw.y, s: 1.7, ph: "landing" },
      { x: exit, y: L.taxiSouth, s: 1.15, ph: "taxi_in" },
      { x: exit, y: L.taxiA, s: 1.05, ph: "taxi_in" },
      { x: f.gx, y: L.taxiA, s: 0.95, ph: "taxi_in" },
      { x: f.gx, y: f.gy + 10, s: 0.6, ph: "taxi_in" }
    ];
  }

  function pathDepart(f, L) {
    var rw = L.rw[f.rw] || L.rw[0];
    if (rw.closed) rw = L.rw[0];
    var exit = nearest(L.exits, f.gx);
    var endX = L.w * 1.08;
    return [
      { x: f.gx, y: f.gy + 10, s: 0.35, ph: "pushback" },
      { x: f.gx, y: L.taxiA, s: 0.55, ph: "pushback" },
      { x: exit, y: L.taxiA, s: 0.95, ph: "taxi_out" },
      { x: exit, y: L.taxiB, s: 1.0, ph: "taxi_out" },
      { x: rw.x1 + 30, y: rw.y, s: 1.1, ph: "taxi_out" },
      { x: rw.x2 - 20, y: rw.y, s: 2.3, ph: "takeoff" },
      { x: endX, y: rw.y - 22, s: 2.6, ph: "airborne" }
    ];
  }

  function nearest(arr, x) {
    var best = arr[0];
    var d = 1e9;
    for (var i = 0; i < arr.length; i++) {
      var dd = Math.abs(arr[i] - x);
      if (dd < d) {
        d = dd;
        best = arr[i];
      }
    }
    return best;
  }

  function assignPaths() {
    var L = S.layout;
    for (var i = 0; i < S.flights.length; i++) {
      var f = S.flights[i];
      if (f.kind === "arr") f.path = pathArrive(f, L);
      else f.path = pathDepart(f, L);
      var st = f.path[0];
      f.x = st.x;
      f.y = st.y;
      f.pathT = 0;
      f.phase = st.ph;
    }
  }

  function spawnVehicles(p, L) {
    var rng = mulberry32(p.seed + 44);
    var types = ["tug", "fuel", "bag", "cat", "ice"];
    var n = clamp(6 + Math.round(p.groundCrews * 0.45), 8, 22);
    var list = [];
    for (var i = 0; i < n; i++) {
      var g = L.gates[Math.floor(rng() * L.gates.length)];
      var typ = types[i % types.length];
      if (typ === "ice" && p.visibilityKm > 4 && p.windSpeedKts < 20 && i > 2) typ = "bag";
      list.push({
        id: "V" + i,
        type: typ,
        x: g.x + (rng() - 0.5) * 22,
        y: g.y + 18 + rng() * 28,
        tx: g.x + (rng() - 0.5) * 16,
        ty: g.y + 22 + rng() * 16,
        spd: 0.35 + rng() * 0.45,
        hot: false
      });
    }
    if (S.incidents.vehicle && list.length >= 2) {
      list[0].tx = L.w * 0.5;
      list[0].ty = L.taxiA;
      list[1].tx = L.w * 0.5;
      list[1].ty = L.taxiA;
    }
    return list;
  }

  function rebuildWorld() {
    var canvas = document.getElementById("airport-canvas");
    if (!canvas) return;
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(320, rect.width || 900);
    var h = Math.max(200, rect.height || 480);
    var p = liveParams();
    S.layout = buildLayout(w, h, p.gateCount);
    S.flights = spawnFlights(p);
    assignPaths();
    S.vehicles = spawnVehicles(p, S.layout);
    S.timeMin = 0;
    S.conflicts = [];
    applyTimeToFlights(0);
  }

  function phaseProgress(ph) {
    var map = {
      approach: 8,
      landing: 22,
      taxi_in: 40,
      gate: 62,
      pushback: 74,
      taxi_out: 86,
      takeoff: 95,
      airborne: 100,
      hold: 18
    };
    return map[ph] || 0;
  }

  function applyTimeToFlights(now) {
    var L = S.layout;
    var vis = visNorm(liveParams().visibilityKm);
    var slow = 0.55 + 0.45 * vis;
    if (S.incidents.runway) slow *= 0.82;
    for (var i = 0; i < S.flights.length; i++) {
      var f = S.flights[i];
      var start = f.kind === "arr" ? f.eta - 7 : f.etd - 18;
      var elapsed = now - start;
      if (elapsed < 0) {
        f.phase = f.kind === "arr" ? "approach" : "gate";
        if (f.kind === "dep") {
          f.x = f.gx;
          f.y = f.gy + 8;
          f.pathT = 0;
        } else {
          var a0 = f.path[0];
          f.x = a0.x;
          f.y = a0.y;
        }
        f.progress = f.kind === "dep" ? 55 : 2;
        f.occ = false;
        continue;
      }
      if (f.kind === "arr" && now > f.etd + 8) {
        f.phase = "airborne";
        f.progress = 100;
        f.x = -40;
        f.y = -40;
        f.occ = false;
        continue;
      }
      var path = f.kind === "arr" ? f.path : now >= f.etd - 16 ? pathDepart(f, L) : f.path;
      if (f.kind === "dep" && now < f.etd - 16) {
        f.phase = "gate";
        f.x = f.gx;
        f.y = f.gy + 8;
        f.progress = 40 + 20 * clamp((now - f.eta) / Math.max(4, f.etd - f.eta), 0, 1);
        f.occ = false;
        continue;
      }
      var distNeed = elapsed * 20 * slow;
      var acc = 0;
      var placed = false;
      for (var s = 0; s < path.length - 1; s++) {
        var a = path[s];
        var b = path[s + 1];
        var seg = Math.hypot(b.x - a.x, b.y - a.y) / Math.max(0.25, a.s);
        if (acc + seg >= distNeed) {
          var u = (distNeed - acc) / Math.max(0.001, seg);
          f.x = a.x + (b.x - a.x) * u;
          f.y = a.y + (b.y - a.y) * u;
          f.hdg = Math.atan2(b.y - a.y, b.x - a.x);
          f.phase = a.ph;
          f.occ = a.ph === "landing" || a.ph === "takeoff";
          placed = true;
          break;
        }
        acc += seg;
      }
      if (!placed) {
        var last = path[path.length - 1];
        f.x = last.x;
        f.y = last.y;
        f.phase = last.ph;
        f.occ = false;
        if (f.kind === "dep") f.phase = "airborne";
        if (f.kind === "arr" && now <= f.etd) {
          f.phase = "gate";
          f.x = f.gx;
          f.y = f.gy + 8;
        }
      }
      if (f.phase === "landing" || f.phase === "takeoff") {
        var rw = L.rw[f.rw];
        if (rw && rw.closed && f.rw === 1) {
          f.rw = 0;
          f.phase = "hold";
        }
      }
      f.progress = phaseProgress(f.phase);
    }
  }

  function stepVehicles(dtMin) {
    var L = S.layout;
    var rngHold = 0;
    for (var i = 0; i < S.vehicles.length; i++) {
      var v = S.vehicles[i];
      var dx = v.tx - v.x;
      var dy = v.ty - v.y;
      var d = Math.hypot(dx, dy);
      var step = v.spd * dtMin * 22;
      if (d < 4) {
        rngHold = (i * 17 + Math.floor(S.timeMin * 3)) % L.gates.length;
        var g = L.gates[rngHold];
        if (S.incidents.vehicle && i < 2) {
          v.tx = L.w * 0.5 + (i === 0 ? -6 : 6);
          v.ty = L.taxiA;
        } else {
          v.tx = g.x + ((i % 5) - 2) * 8;
          v.ty = g.y + 20 + (i % 3) * 8;
        }
      } else {
        v.x += (dx / d) * Math.min(step, d);
        v.y += (dy / d) * Math.min(step, d);
      }
    }
  }

  function detectConflicts() {
    S.conflicts = [];
    var list = S.flights;
    var i, j, f, g;
    for (i = 0; i < list.length; i++) {
      list[i].hot = false;
      if (list[i].phase === "airborne" || list[i].phase === "gate") continue;
      for (j = i + 1; j < list.length; j++) {
        if (list[j].phase === "airborne" || list[j].phase === "gate") continue;
        f = list[i];
        g = list[j];
        var d = Math.hypot(f.x - g.x, f.y - g.y);
        if (d < 16) {
          f.hot = true;
          g.hot = true;
          S.conflicts.push({ x: (f.x + g.x) / 2, y: (f.y + g.y) / 2, a: f.callsign, b: g.callsign });
        }
      }
    }
    if (S.incidents.vehicle) {
      var v0 = S.vehicles[0];
      var v1 = S.vehicles[1];
      if (v0 && v1) {
        v0.hot = true;
        v1.hot = true;
        S.conflicts.push({ x: (v0.x + v1.x) / 2, y: (v0.y + v1.y) / 2, a: "VEH", b: "VEH" });
      }
    } else {
      for (i = 0; i < S.vehicles.length; i++) S.vehicles[i].hot = false;
    }
    var occ = [false, false];
    for (i = 0; i < list.length; i++) {
      if (list[i].occ) {
        if (occ[list[i].rw]) {
          list[i].hot = true;
          S.conflicts.push({ x: list[i].x, y: list[i].y, a: list[i].callsign, b: "RWY" });
        }
        occ[list[i].rw] = true;
      }
    }
  }

  function tick(dtMin) {
    if (dtMin <= 0) return;
    var before = Math.floor(S.timeMin);
    S.timeMin += dtMin;
    S.rainPhase += dtMin;
    applyTimeToFlights(S.timeMin);
    stepVehicles(dtMin);
    detectConflicts();
    if (Math.floor(S.timeMin) !== before && Math.floor(S.timeMin) % 6 === 0) {
      var k = liveKpis();
      if (S.conflicts.length) {
        addEvent("conflict", "상충 " + S.conflicts.length + "건 감지", S.conflicts.length + " conflict mark(s)");
      }
      if (k.status === "critical" && before % 12 === 0) {
        addEvent("kpi", "KPI 심각 — 회복 " + k.recoveryMinutes + "분", "Critical KPIs — recovery " + k.recoveryMinutes + " min");
      }
    }
  }

  /* ---------- canvas ---------- */

  function resizeCanvas() {
    var canvas = document.getElementById("airport-canvas");
    if (!canvas) return;
    var wrap = canvas.parentElement;
    var w = wrap.clientWidth || 900;
    var h = Math.max(220, Math.min(560, w * 640 / 1200));
    if (window.matchMedia("(max-width: 430px)").matches) h = Math.max(220, Math.min(320, w * 0.62));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var old = S.layout;
    S.layout = buildLayout(w, h, liveParams().gateCount);
    if (old && S.flights.length) {
      var sx = w / old.w;
      var sy = h / old.h;
      var i;
      for (i = 0; i < S.flights.length; i++) {
        S.flights[i].x *= sx;
        S.flights[i].y *= sy;
        S.flights[i].gx *= sx;
        S.flights[i].gy *= sy;
      }
      for (i = 0; i < S.vehicles.length; i++) {
        S.vehicles[i].x *= sx;
        S.vehicles[i].y *= sy;
        S.vehicles[i].tx *= sx;
        S.vehicles[i].ty *= sy;
      }
      assignPaths();
    }
  }

  function draw() {
    var canvas = document.getElementById("airport-canvas");
    if (!canvas || !S.layout) return;
    var ctx = canvas.getContext("2d");
    var L = S.layout;
    var w = L.w;
    var h = L.h;
    var p = liveParams();
    var vis = visNorm(p.visibilityKm);

    ctx.clearRect(0, 0, w, h);
    var grd = ctx.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#0b1624");
    grd.addColorStop(1, "#081018");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#102016";
    ctx.fillRect(0, h * 0.5, w, h * 0.5);
    ctx.fillStyle = "#1a2433";
    ctx.fillRect(0, 0, w, h * 0.38);

    drawTerminal(ctx, L);
    drawTaxi(ctx, L);
    drawRunway(ctx, L.rw[0], !L.rw[0].closed);
    drawRunway(ctx, L.rw[1], !L.rw[1].closed);
    drawGates(ctx, L);
    drawVehicles(ctx);
    drawFlights(ctx);
    drawConflicts(ctx);
    drawCompass(ctx, w, h);
    drawWindsock(ctx, L, p);

    if (vis < 0.75) {
      ctx.fillStyle = "rgba(180,195,210," + ((1 - vis) * 0.38).toFixed(3) + ")";
      ctx.fillRect(0, 0, w, h);
    }
    if (!S.reduced && (p.windSpeedKts > 26 || p.visibilityKm < 3.2 || p.disruptionLevel > 0.5)) {
      drawRain(ctx, w, h, p);
    }
    if (L.rw[1].closed) {
      ctx.save();
      ctx.strokeStyle = "#ff6b6b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(L.rw[1].x1 + 20, L.rw[1].y - 10);
      ctx.lineTo(L.rw[1].x2 - 20, L.rw[1].y + 10);
      ctx.moveTo(L.rw[1].x1 + 20, L.rw[1].y + 10);
      ctx.lineTo(L.rw[1].x2 - 20, L.rw[1].y - 10);
      ctx.stroke();
      ctx.fillStyle = "#ff8a8a";
      ctx.font = "600 11px system-ui,sans-serif";
      ctx.fillText(S.lang === "ko" ? "15R/33L 폐쇄" : "15R/33L CLOSED", L.rw[1].x1 + 24, L.rw[1].y - 16);
      ctx.restore();
    }
  }

  function drawTerminal(ctx, L) {
    var t = L.terminal;
    ctx.fillStyle = "#1c2a3d";
    roundRect(ctx, t.x, t.y, t.w, t.h, 8);
    ctx.fill();
    ctx.strokeStyle = "#3a4e6a";
    ctx.stroke();
    var i;
    for (i = 0; i < 18; i++) {
      ctx.fillStyle = i % 4 === 0 ? "#f5c16c" : "#7db4ff";
      ctx.globalAlpha = 0.55;
      ctx.fillRect(t.x + 12 + i * (t.w / 18), t.y + 10, 6, 8);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#93a0b8";
    ctx.font = "600 11px system-ui,sans-serif";
    ctx.fillText(S.lang === "ko" ? "여객 터미널" : "TERMINAL", t.x + 12, t.y + t.h - 8);
    var tw = L.tower;
    ctx.fillStyle = "#2a384c";
    ctx.fillRect(tw.x + tw.w * 0.32, tw.y + 20, tw.w * 0.36, tw.h);
    ctx.fillStyle = "#3d556e";
    ctx.fillRect(tw.x, tw.y + 8, tw.w, 16);
    ctx.fillStyle = "#8ad4ff";
    ctx.fillRect(tw.x + 3, tw.y + 11, tw.w - 6, 7);
    ctx.fillStyle = "#3ee0c5";
    ctx.fillRect(tw.x + tw.w * 0.45, tw.y, 2, 8);
  }

  function drawTaxi(ctx, L) {
    ctx.strokeStyle = "#2d384c";
    ctx.lineWidth = 18;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(L.w * 0.06, L.taxiA);
    ctx.lineTo(L.w * 0.94, L.taxiA);
    ctx.moveTo(L.w * 0.06, L.taxiB);
    ctx.lineTo(L.w * 0.94, L.taxiB);
    ctx.moveTo(L.w * 0.06, L.taxiSouth);
    ctx.lineTo(L.w * 0.94, L.taxiSouth);
    ctx.moveTo(L.w * 0.08, L.taxiBot);
    ctx.lineTo(L.w * 0.92, L.taxiBot);
    var i;
    for (i = 0; i < L.exits.length; i++) {
      ctx.moveTo(L.exits[i], L.taxiA);
      ctx.lineTo(L.exits[i], L.rw[1].y + 8);
    }
    ctx.stroke();
    ctx.strokeStyle = "#c9a227";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(L.w * 0.06, L.taxiA);
    ctx.lineTo(L.w * 0.94, L.taxiA);
    ctx.moveTo(L.w * 0.06, L.taxiB);
    ctx.lineTo(L.w * 0.94, L.taxiB);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#3b82c4";
    for (i = 0; i < 24; i++) {
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.arc(L.w * 0.07 + i * (L.w * 0.037), L.taxiA - 10, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawRunway(ctx, rw, open) {
    ctx.fillStyle = open ? "#3d4454" : "#3a2a2a";
    ctx.fillRect(rw.x1, rw.y - 11, rw.x2 - rw.x1, 22);
    ctx.strokeStyle = "#d9dde6";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(rw.x1 + 20, rw.y);
    ctx.lineTo(rw.x2 - 20, rw.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#e8eef8";
    ctx.font = "700 10px ui-monospace,monospace";
    var parts = rw.id.split("/");
    ctx.fillText(parts[0], rw.x1 + 6, rw.y + 4);
    ctx.fillText(parts[1], rw.x2 - 28, rw.y + 4);
    var i;
    ctx.fillStyle = "#f3f6fb";
    for (i = 0; i < 8; i++) {
      ctx.fillRect(rw.x1 + 36 + i * 5, rw.y - 9, 2, 7);
      ctx.fillRect(rw.x2 - 70 + i * 5, rw.y + 2, 2, 7);
    }
  }

  function drawGates(ctx, L) {
    for (var i = 0; i < L.gates.length; i++) {
      var g = L.gates[i];
      ctx.strokeStyle = g.out ? "#ff6b6b" : "#7db4ff";
      ctx.fillStyle = g.out ? "rgba(255,80,80,0.15)" : "rgba(125,180,255,0.12)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(g.x, g.y + 8, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = g.out ? "#ff8a8a" : "#b9cceb";
      ctx.font = "600 9px ui-monospace,monospace";
      ctx.textAlign = "center";
      ctx.fillText(g.id, g.x, g.y - 4);
      ctx.textAlign = "left";
    }
  }

  function drawFlights(ctx) {
    for (var i = 0; i < S.flights.length; i++) {
      var f = S.flights[i];
      if (f.phase === "airborne" && (f.x < -20 || f.x > S.layout.w + 16)) continue;
      if (f.kind === "arr" && S.timeMin < f.eta - 8) continue;
      var px = f.x;
      var py = f.y;
      if (px < 8) px = 8;
      if (px > S.layout.w - 8) px = S.layout.w - 8;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(f.hdg || 0);
      ctx.fillStyle = f.hot ? "#ff6b6b" : f.kind === "arr" ? "#e9fff9" : "#f5c16c";
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(-9, 6);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-9, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      if (S.selected === f.id || f.hot || f.phase !== "gate") {
        ctx.fillStyle = f.hot ? "#ff8a8a" : "#3ee0c5";
        ctx.font = "600 9px ui-monospace,monospace";
        ctx.fillText(f.callsign, px + 10, py - 8);
      }
    }
  }

  function drawVehicles(ctx) {
    var colors = { tug: "#ff9f4a", fuel: "#e6c84a", bag: "#63d47a", cat: "#f0a0c8", ice: "#8ad4ff" };
    var glyphs = { tug: "견", fuel: "유", bag: "수", cat: "식", ice: "빙" };
    for (var i = 0; i < S.vehicles.length; i++) {
      var v = S.vehicles[i];
      ctx.fillStyle = v.hot ? "#ff6b6b" : colors[v.type] || "#ccc";
      ctx.fillRect(v.x - 4, v.y - 3, 8, 6);
      if (S.layout.w > 520) {
        ctx.fillStyle = "#0b1220";
        ctx.font = "700 7px system-ui,sans-serif";
        ctx.fillText(glyphs[v.type] || "·", v.x - 3, v.y + 2);
      }
    }
  }

  function drawConflicts(ctx) {
    for (var i = 0; i < S.conflicts.length; i++) {
      var c = S.conflicts[i];
      ctx.strokeStyle = "rgba(255,107,107,0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      var r = S.reduced ? 12 : 10 + (Math.sin(S.timeMin * 8 + i) * 3);
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawCompass(ctx, w, h) {
    ctx.save();
    ctx.translate(28, h - 28);
    ctx.strokeStyle = "#5b6b84";
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#3ee0c5";
    ctx.font = "700 9px system-ui,sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("N", 0, -16);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(3, 6);
    ctx.lineTo(-3, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawWindsock(ctx, L, p) {
    var x = L.w * 0.9;
    var y = L.h * 0.22;
    ctx.strokeStyle = "#93a0b8";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + 22);
    ctx.stroke();
    var ang = 0.15 + p.windSpeedKts / 80;
    ctx.fillStyle = "#f5c16c";
    ctx.beginPath();
    ctx.moveTo(x, y + 2);
    ctx.lineTo(x + 16, y + 4 + ang * 8);
    ctx.lineTo(x + 16, y + 10 + ang * 8);
    ctx.closePath();
    ctx.fill();
  }

  function drawRain(ctx, w, h, p) {
    ctx.strokeStyle = "rgba(180,210,230,0.28)";
    ctx.lineWidth = 1;
    var n = 40;
    var off = (S.rainPhase * 80) % 40;
    for (var i = 0; i < n; i++) {
      var x = ((i * 97) % w);
      var y = ((i * 53 + off * 4) % h);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + p.windSpeedKts * 0.15, y + 8);
      ctx.stroke();
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ---------- UI bindings ---------- */

  function el(id) {
    return document.getElementById(id);
  }

  function fmtClock(min) {
    var m = Math.max(0, Math.floor(min));
    var hh = String(Math.floor(m / 60)).padStart(2, "0");
    var mm = String(m % 60).padStart(2, "0");
    return "T+" + hh + ":" + mm;
  }

  function fmtEta(min) {
    var base = 8 * 60;
    var tmin = Math.round(base + min);
    if (tmin < 0) tmin += 24 * 60;
    var hh = String(Math.floor((tmin / 60) % 24)).padStart(2, "0");
    var mm = String(((tmin % 60) + 60) % 60).padStart(2, "0");
    return hh + ":" + mm;
  }

  function applyI18n() {
    var d = t();
    document.documentElement.lang = S.lang;
    document.title = d.title + " · Airport Ground Operations Twin";
    el("app-title").textContent = d.title;
    el("app-tagline").textContent = d.tagline;
    el("btn-start").textContent = d.start;
    el("btn-pause").textContent = d.pause;
    el("btn-step").textContent = d.step;
    el("btn-reset").textContent = d.reset;
    el("lbl-speed").textContent = d.speed;
    el("surface-heading").textContent = d.surface;
    el("surface-sub").textContent = d.surfaceSub;
    el("legend-title").textContent = d.legend;
    el("lbl-incidents").textContent = d.incidents;
    el("inc-runway").textContent = d.incRw;
    el("inc-gate").textContent = d.incGt;
    el("inc-vehicle").textContent = d.incVeh;
    el("kpi-heading").textContent = d.kpi;
    el("ctrl-heading").textContent = d.controls;
    el("board-heading").textContent = d.board;
    el("lbl-search").textContent = d.search;
    el("flight-search").placeholder = d.search;
    el("tools-heading").textContent = d.tools;
    el("ab-heading").textContent = d.ab;
    el("snap-a").textContent = d.snapA;
    el("snap-b").textContent = d.snapB;
    el("snap-clear").textContent = d.snapClear;
    el("tl-heading").textContent = d.timeline;
    el("io-heading").textContent = d.io;
    el("btn-export").textContent = d.exp;
    el("btn-save").textContent = d.save;
    el("btn-restore").textContent = d.restore;
    el("io-note").textContent = d.ioNote;
    el("explain-heading").textContent = d.explain;
    el("disclaimer").textContent = d.disclaimer;
    el("foot-copy").textContent = d.foot;
    el("th-call").textContent = d.call;
    el("th-st").textContent = d.st;
    el("th-gt").textContent = d.gt;
    el("th-eta").textContent = d.eta;
    el("th-etd").textContent = d.etd;
    el("th-delay").textContent = d.delay;
    el("th-prog").textContent = d.prog;
    if (el("canvas-desc")) el("canvas-desc").textContent = d.canvasDesc;
    var legs = document.querySelectorAll("[data-i18n]");
    for (var li = 0; li < legs.length; li++) {
      var lk = legs[li].getAttribute("data-i18n");
      if (d.legendItems[lk]) legs[li].textContent = d.legendItems[lk];
    }
    el("lang-ko").classList.toggle("is-active", S.lang === "ko");
    el("lang-en").classList.toggle("is-active", S.lang === "en");
    el("lang-ko").setAttribute("aria-pressed", S.lang === "ko" ? "true" : "false");
    el("lang-en").setAttribute("aria-pressed", S.lang === "en" ? "true" : "false");
    var presetBtns = document.querySelectorAll("[data-preset]");
    for (var i = 0; i < presetBtns.length; i++) {
      var key = presetBtns[i].getAttribute("data-preset");
      presetBtns[i].textContent = d.presets[key];
    }
    var labels = document.querySelectorAll("[data-param-label]");
    for (i = 0; i < labels.length; i++) {
      var pk = labels[i].getAttribute("data-param-label");
      labels[i].textContent = d.params[pk];
    }
  }

  function buildParamForm() {
    var form = el("param-form");
    form.innerHTML = "";
    for (var i = 0; i < PARAM_META.length; i++) {
      var m = PARAM_META[i];
      var field = document.createElement("div");
      field.className = "field";
      var lab = document.createElement("label");
      lab.setAttribute("for", "p-" + m.key);
      lab.setAttribute("data-param-label", m.key);
      lab.textContent = t().params[m.key];
      var val = document.createElement("span");
      val.className = "val";
      val.id = "v-" + m.key;
      var inp = document.createElement("input");
      inp.type = "range";
      inp.id = "p-" + m.key;
      inp.min = String(m.min);
      inp.max = String(m.max);
      inp.step = String(m.step);
      inp.value = String(S.params[m.key]);
      inp.setAttribute("aria-valuemin", String(m.min));
      inp.setAttribute("aria-valuemax", String(m.max));
      field.appendChild(lab);
      field.appendChild(val);
      field.appendChild(inp);
      form.appendChild(field);
      inp.addEventListener("input", onParamInput);
    }
    syncParamLabels();
  }

  function syncParamLabels() {
    for (var i = 0; i < PARAM_META.length; i++) {
      var m = PARAM_META[i];
      var node = el("v-" + m.key);
      var inp = el("p-" + m.key);
      if (!node || !inp) continue;
      var v = parseFloat(inp.value);
      if (m.key === "disruptionLevel") node.textContent = v.toFixed(2);
      else if (m.key === "visibilityKm") node.textContent = v.toFixed(1);
      else node.textContent = String(Math.round(v * 100) / 100);
      inp.setAttribute("aria-valuenow", inp.value);
      inp.setAttribute("aria-label", t().params[m.key]);
    }
  }

  function onParamInput(ev) {
    var id = ev.target.id.slice(2);
    var v = parseFloat(ev.target.value);
    S.params[id] = id === "seed" || id === "gateCount" || id === "groundCrews" ? Math.round(v) : v;
    syncParamLabels();
    if (id === "seed" || id === "gateCount") {
      rebuildWorld();
      addEvent("param", "시드/게이트 재생성", "Seed/gates rebuilt");
    } else if (S.layout) {
      S.layout = buildLayout(S.layout.w, S.layout.h, liveParams().gateCount);
    }
    renderChrome();
    draw();
  }

  function setParams(obj, rebuild) {
    S.params = sanitize(obj);
    for (var i = 0; i < PARAM_META.length; i++) {
      var m = PARAM_META[i];
      var inp = el("p-" + m.key);
      if (inp) inp.value = String(S.params[m.key]);
    }
    syncParamLabels();
    if (rebuild) rebuildWorld();
    renderChrome();
    draw();
  }

  function renderKpis() {
    var k = liveKpis();
    var d = t();
    var box = el("kpi-grid");
    var html = "";
    for (var i = 0; i < KPI_KEYS.length; i++) {
      var key = KPI_KEYS[i];
      var meta = d.kpis[key];
      var val = k[key];
      html +=
        '<div class="kpi"><div class="k">' +
        meta.l +
        '</div><div class="v">' +
        val +
        ' <span class="u">' +
        meta.u +
        "</span></div></div>";
    }
    box.innerHTML = html;
    var pill = el("status-pill");
    pill.dataset.status = k.status;
    pill.textContent = (S.lang === "ko" ? "상태 · " : "Status · ") + d.status[k.status];
    var list = el("explain-list");
    list.innerHTML = "";
    for (i = 0; i < k.explanations.length; i++) {
      var li = document.createElement("li");
      li.textContent = k.explanations[i];
      list.appendChild(li);
    }
    return k;
  }

  function renderBoard() {
    var d = t();
    var q = S.query.trim().toLowerCase();
    var rows = S.flights.slice().sort(function (a, b) {
      return a.eta - b.eta;
    });
    var tb = el("board-body");
    tb.innerHTML = "";
    for (var i = 0; i < rows.length; i++) {
      var f = rows[i];
      if (q && f.callsign.toLowerCase().indexOf(q) === -1) continue;
      var tr = document.createElement("tr");
      if (f.hot) tr.className = "is-hot";
      if (S.selected === f.id) tr.classList.add("is-sel");
      tr.dataset.id = f.id;
      var ph = d.phase[f.phase] || f.phase;
      tr.innerHTML =
        "<td>" +
        f.callsign +
        "</td><td>" +
        ph +
        "</td><td>" +
        f.gate +
        "</td><td>" +
        fmtEta(f.eta) +
        "</td><td>" +
        fmtEta(f.etd) +
        "</td><td>" +
        (d.delayCause[f.delay] || f.delay) +
        '</td><td><span class="prog" aria-hidden="true"><i style="width:' +
        clamp(f.progress, 0, 100) +
        '%"></i></span> ' +
        Math.round(clamp(f.progress, 0, 100)) +
        "%</td>";
      tr.tabIndex = 0;
      tr.addEventListener("click", onRowPick);
      tr.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          onRowPick(ev);
        }
      });
      tb.appendChild(tr);
    }
  }

  function onRowPick(ev) {
    var tr = ev.currentTarget;
    S.selected = tr.dataset.id || "";
    renderBoard();
    draw();
  }

  function renderTimeline() {
    var ol = el("timeline");
    ol.innerHTML = "";
    for (var i = 0; i < S.events.length; i++) {
      var e = S.events[i];
      var li = document.createElement("li");
      li.innerHTML = "<time>" + fmtClock(e.t) + "</time><span>" + (S.lang === "ko" ? e.ko : e.en) + "</span>";
      ol.appendChild(li);
    }
  }

  function renderAB() {
    var box = el("ab-table");
    var d = t();
    if (!S.snaps.a && !S.snaps.b) {
      box.textContent = d.emptyAb;
      return;
    }
    var html = "<table><thead><tr><th>" + d.metric + "</th><th>A</th><th>B</th><th>Δ</th></tr></thead><tbody>";
    for (var i = 0; i < KPI_KEYS.length; i++) {
      var key = KPI_KEYS[i];
      var va = S.snaps.a ? S.snaps.a.kpis[key] : "—";
      var vb = S.snaps.b ? S.snaps.b.kpis[key] : "—";
      var delta = "";
      var cls = "";
      if (S.snaps.a && S.snaps.b) {
        var dv = round(S.snaps.b.kpis[key] - S.snaps.a.kpis[key], 3);
        delta = (dv > 0 ? "+" : "") + dv;
        if (dv > 0) cls = "delta-up";
        if (dv < 0) cls = "delta-down";
      }
      html +=
        "<tr><td>" +
        d.kpis[key].l +
        "</td><td>" +
        va +
        "</td><td>" +
        vb +
        '</td><td class="' +
        cls +
        '">' +
        delta +
        "</td></tr>";
    }
    html += "</tbody></table>";
    box.innerHTML = html;
  }

  function renderChrome() {
    var p = liveParams();
    el("sim-clock").textContent = fmtClock(S.timeMin);
    el("wx-line").textContent = t().wx(p.visibilityKm, p.windSpeedKts);
    renderKpis();
    renderBoard();
    renderTimeline();
    renderAB();
    var live = el("live-status");
    var k = liveKpis();
    live.textContent =
      t().status[k.status] +
      " · " +
      t().kpis.throughputPerHour.l +
      " " +
      k.throughputPerHour +
      " · " +
      t().kpis.conflictRisk.l +
      " " +
      k.conflictRisk;
    el("inc-runway").setAttribute("aria-pressed", S.incidents.runway ? "true" : "false");
    el("inc-gate").setAttribute("aria-pressed", S.incidents.gate ? "true" : "false");
    el("inc-vehicle").setAttribute("aria-pressed", S.incidents.vehicle ? "true" : "false");
    el("btn-start").disabled = S.running;
    el("btn-pause").disabled = !S.running;
  }

  function announce(msg) {
    el("live-status").textContent = msg;
  }

  function start() {
    if (S.running) return;
    S.running = true;
    S.lastTs = 0;
    if (!S.raf) S.raf = requestAnimationFrame(loop);
    addEvent("ctrl", "시뮬레이션 시작", "Simulation started");
    renderChrome();
  }

  function pause() {
    S.running = false;
    addEvent("ctrl", "일시정지", "Paused");
    renderChrome();
  }

  function stepOnce() {
    tick(1);
    draw();
    renderChrome();
  }

  function resetAll() {
    S.incidents = { runway: false, gate: false, vehicle: false };
    S.timeMin = 0;
    S.events = [];
    S.selected = "";
    S.conflicts = [];
    rebuildWorld();
    addEvent("ctrl", "초기화", "Reset");
    draw();
    renderChrome();
  }

  function loop(ts) {
    if (!S.running) {
      S.raf = 0;
      S.lastTs = 0;
      return;
    }
    if (!S.lastTs) S.lastTs = ts;
    var dtMs = ts - S.lastTs;
    S.lastTs = ts;
    if (dtMs > 250) dtMs = 250;
    var dtMin = (dtMs / 1000) * S.speed * 0.45;
    tick(dtMin);
    draw();
    if (Math.floor(S.timeMin * 2) !== Math.floor((S.timeMin - dtMin) * 2)) renderChrome();
    S.raf = requestAnimationFrame(loop);
  }

  function stopLoop() {
    S.running = false;
    if (S.raf) {
      cancelAnimationFrame(S.raf);
      S.raf = 0;
    }
    S.lastTs = 0;
  }

  function takeSnap(which) {
    S.snaps[which] = {
      at: S.timeMin,
      params: copy(liveParams()),
      kpis: liveKpis()
    };
    addEvent("snap", "스냅샷 " + which.toUpperCase(), "Snapshot " + which.toUpperCase());
    announce(t().snapStored);
    renderAB();
    renderTimeline();
  }

  function exportJson() {
    var payload = {
      name: "Airport Ground Operations Twin",
      timeMin: S.timeMin,
      params: sanitize(S.params),
      incidents: copy(S.incidents),
      kpis: liveKpis(),
      flights: S.flights.map(function (f) {
        return {
          callsign: f.callsign,
          kind: f.kind,
          gate: f.gate,
          phase: f.phase,
          eta: f.eta,
          etd: f.etd,
          delay: f.delay,
          progress: f.progress
        };
      }),
      events: S.events.slice(0, 24)
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    var url = URL.createObjectURL(blob);
    a.href = url;
    a.download = "airport-twin-export.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 0);
  }

  function saveLocal() {
    try {
      var data = {
        params: sanitize(S.params),
        incidents: copy(S.incidents),
        lang: S.lang,
        speed: S.speed,
        timeMin: S.timeMin,
        snaps: S.snaps
      };
      localStorage.setItem(STORE_KEY, JSON.stringify(data));
      announce(t().saved);
    } catch (err) {
      announce(t().noSave);
    }
  }

  function restoreLocal() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) {
        announce(t().noSave);
        return;
      }
      var data = JSON.parse(raw);
      S.lang = data.lang === "en" ? "en" : "ko";
      S.speed = num(data.speed, 1);
      el("sel-speed").value = String(S.speed);
      S.incidents = {
        runway: !!(data.incidents && data.incidents.runway),
        gate: !!(data.incidents && data.incidents.gate),
        vehicle: !!(data.incidents && data.incidents.vehicle)
      };
      S.snaps = data.snaps || { a: null, b: null };
      setParams(data.params || DEFAULTS, true);
      S.timeMin = num(data.timeMin, 0);
      applyTimeToFlights(S.timeMin);
      applyI18n();
      draw();
      renderChrome();
      announce(t().restored);
    } catch (err) {
      announce(t().noSave);
    }
  }

  function toggleIncident(key) {
    S.incidents[key] = !S.incidents[key];
    if (S.layout) S.layout.rw[1].closed = S.incidents.runway;
    if (key === "gate" || key === "runway") {
      rebuildWorld();
    } else {
      S.vehicles = spawnVehicles(liveParams(), S.layout);
    }
    var names = {
      runway: ["활주로 폐쇄", "Runway closure"],
      gate: ["게이트 장애", "Gate outage"],
      vehicle: ["지상차량 상충", "Vehicle conflict"]
    };
    addEvent(
      "inc",
      names[key][0] + (S.incidents[key] ? " 켜짐" : " 꺼짐"),
      names[key][1] + (S.incidents[key] ? " on" : " off")
    );
    detectConflicts();
    draw();
    renderChrome();
  }

  function onKey(ev) {
    var tag = (ev.target && ev.target.tagName) || "";
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") {
      if (ev.key === "Escape") ev.target.blur();
      return;
    }
    if (ev.key === " " || ev.code === "Space") {
      ev.preventDefault();
      if (S.running) pause();
      else start();
    } else if (ev.key === "." || ev.key === "n" || ev.key === "N") {
      ev.preventDefault();
      stepOnce();
    } else if (ev.key === "r" || ev.key === "R") {
      ev.preventDefault();
      resetAll();
    } else if (ev.key === "/") {
      ev.preventDefault();
      el("flight-search").focus();
    } else if (ev.key === "1") {
      setSpeed(0.5);
    } else if (ev.key === "2") {
      setSpeed(1);
    } else if (ev.key === "3") {
      setSpeed(2);
    } else if (ev.key === "4") {
      setSpeed(4);
    } else if (ev.key === "5") {
      setSpeed(8);
    }
  }

  function setSpeed(v) {
    S.speed = v;
    el("sel-speed").value = String(v);
  }

  function pickCanvas(ev) {
    var canvas = el("airport-canvas");
    var rect = canvas.getBoundingClientRect();
    var x = (ev.clientX - rect.left) * (S.layout.w / rect.width);
    var y = (ev.clientY - rect.top) * (S.layout.h / rect.height);
    var best = "";
    var bd = 16;
    for (var i = 0; i < S.flights.length; i++) {
      var f = S.flights[i];
      var d = Math.hypot(f.x - x, f.y - y);
      if (d < bd) {
        bd = d;
        best = f.id;
      }
    }
    S.selected = best;
    renderBoard();
    draw();
  }

  function boot() {
    if (!el("airport-canvas")) return;
    S.reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      var onMq = function () {
        S.reduced = !!mq.matches;
      };
      if (mq.addEventListener) mq.addEventListener("change", onMq);
      else if (mq.addListener) mq.addListener(onMq);
    }
    buildParamForm();
    applyI18n();
    resizeCanvas();
    rebuildWorld();
    addEvent("boot", "트윈 준비 완료", "Twin ready");
    draw();
    renderChrome();

    el("btn-start").addEventListener("click", start);
    el("btn-pause").addEventListener("click", pause);
    el("btn-step").addEventListener("click", stepOnce);
    el("btn-reset").addEventListener("click", resetAll);
    el("sel-speed").addEventListener("change", function () {
      S.speed = parseFloat(el("sel-speed").value) || 1;
    });
    el("lang-ko").addEventListener("click", function () {
      S.lang = "ko";
      applyI18n();
      renderChrome();
    });
    el("lang-en").addEventListener("click", function () {
      S.lang = "en";
      applyI18n();
      renderChrome();
    });
    el("inc-runway").addEventListener("click", function () {
      toggleIncident("runway");
    });
    el("inc-gate").addEventListener("click", function () {
      toggleIncident("gate");
    });
    el("inc-vehicle").addEventListener("click", function () {
      toggleIncident("vehicle");
    });
    el("flight-search").addEventListener("input", function () {
      S.query = el("flight-search").value || "";
      renderBoard();
    });
    el("snap-a").addEventListener("click", function () {
      takeSnap("a");
    });
    el("snap-b").addEventListener("click", function () {
      takeSnap("b");
    });
    el("snap-clear").addEventListener("click", function () {
      S.snaps = { a: null, b: null };
      renderAB();
    });
    el("btn-export").addEventListener("click", exportJson);
    el("btn-save").addEventListener("click", saveLocal);
    el("btn-restore").addEventListener("click", restoreLocal);
    el("airport-canvas").addEventListener("click", pickCanvas);

    var presets = document.querySelectorAll("[data-preset]");
    for (var i = 0; i < presets.length; i++) {
      presets[i].addEventListener("click", function (ev) {
        var key = ev.currentTarget.getAttribute("data-preset");
        var pr = PRESETS[key];
        if (!pr) return;
        S.incidents = { runway: false, gate: false, vehicle: false };
        setParams(pr, true);
        addEvent("preset", "프리셋 " + key, "Preset " + key);
        renderChrome();
        draw();
      });
    }

    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", function () {
      resizeCanvas();
      draw();
    });
    window.addEventListener("pagehide", stopLoop);
    window.addEventListener("beforeunload", stopLoop);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        if (S.raf) {
          cancelAnimationFrame(S.raf);
          S.raf = 0;
        }
        S.lastTs = 0;
      } else if (S.running && !S.raf) {
        S.raf = requestAnimationFrame(loop);
      }
    });

    if (global.navigator && global.navigator.serviceWorker && global.location) {
      var proto = global.location.protocol;
      if (proto === "http:" || proto === "https:") {
        global.navigator.serviceWorker.register("./service-worker.js").then(undefined, function () {});
      }
    }
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
