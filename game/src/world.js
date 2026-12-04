// STARWARD SURVEY — world generation for the Ember Reach.
// One job: build the whole star map from the fixed seed — star, seven
// named planets, five anomaly sites, the hidden Ember Signal, asteroid
// belts and the two fuel stations. Nothing here reads input or draws.

const PLANET_DEFS = [
  { name: "Vessa", kind: "rocky", color: "#c96a4a", dark: "#7e3b28", radius: 42, orbit: 620, angle: 3.49, detail: "craters" },
  { name: "Tallow", kind: "desert", color: "#d9b380", dark: "#9a744a", radius: 54, orbit: 940, angle: 0.70, detail: "moon" },
  { name: "Mirell", kind: "ocean", color: "#4d9de0", dark: "#22609e", radius: 60, orbit: 1180, angle: 5.24, detail: "clouds", station: true },
  { name: "Kestrel", kind: "gas giant", color: "#e0a458", dark: "#a87434", radius: 92, orbit: 1520, angle: 2.27, detail: "ring" },
  { name: "Ivo", kind: "ice", color: "#bfe8ef", dark: "#6fa8b8", radius: 38, orbit: 1780, angle: 4.54, detail: "cracks" },
  { name: "Halcyon", kind: "jungle", color: "#58b368", dark: "#2f7a3e", radius: 50, orbit: 1980, angle: 0.17, detail: "clouds", station: true },
  { name: "Nadir", kind: "volcanic", color: "#5a4a56", dark: "#2e2530", radius: 44, orbit: 2260, angle: 2.97, detail: "lava" },
];

const ANOMALY_DEFS = [
  { name: "SS Meridian Wreck", kind: "wreck", x: 900, y: 900, primary: true, blurb: "a derelict colony ship, cold for decades" },
  { name: "Comet Asha", kind: "comet", x: 4300, y: 700, primary: false, blurb: "an ice comet shedding bright vapour" },
  { name: "Whisper Array", kind: "array", x: 900, y: 2900, primary: false, blurb: "a listening array still humming" },
  { name: "Probe K-77", kind: "probe", x: 4500, y: 2900, primary: false, blurb: "a ruined survey probe, beacon dead" },
  { name: "The Glass Reefs", kind: "reef", x: 2600, y: 520, primary: false, blurb: "a field of singing crystal shards" },
];

const SIGNAL_DEF = {
  name: "The Ember Signal",
  kind: "signal",
  x: 4900,
  y: 1800,
  blurb: "a repeating pulse from the far edge of the Reach",
};

function polarToWorld(orbit, angle) {
  return {
    x: WORLD.starX + Math.cos(angle) * orbit,
    y: WORLD.starY + Math.sin(angle) * orbit,
  };
}

function placeAsteroidBelts(rng) {
  // Two rough rings of rock around the star; the gaps are the safe lanes.
  const belts = [];
  const ringDefs = [
    { orbit: 790, count: 46, spread: 90 },
    { orbit: 1660, count: 58, spread: 110 },
  ];
  for (const ring of ringDefs) {
    for (let i = 0; i < ring.count; i++) {
      const angle = (i / ring.count) * Math.PI * 2 + rng.range(-0.05, 0.05);
      const orbit = ring.orbit + rng.range(-ring.spread, ring.spread);
      belts.push({
        x: WORLD.starX + Math.cos(angle) * orbit,
        y: WORLD.starY + Math.sin(angle) * orbit,
        radius: rng.range(7, 20),
        spin: rng.range(-0.6, 0.6),
        shade: rng.pick(["#8a7f74", "#6e6258", "#9a8d80"]),
      });
    }
  }
  return belts;
}

function buildEmberReach(seed) {
  const rng = makeSeededRandom(seed);

  const planets = PLANET_DEFS.map((def) => {
    const pos = polarToWorld(def.orbit, def.angle);
    return {
      name: def.name,
      kind: def.kind,
      color: def.color,
      dark: def.dark,
      radius: def.radius,
      detail: def.detail,
      station: !!def.station,
      x: pos.x,
      y: pos.y,
      surveyed: false,
      revealed: true,
      surveyProgress: 0,
      primary: true,
    };
  });

  const anomalies = ANOMALY_DEFS.map((def) => ({
    name: def.name,
    kind: def.kind,
    blurb: def.blurb,
    x: def.x,
    y: def.y,
    radius: 34,
    surveyed: false,
    revealed: false,
    surveyProgress: 0,
    primary: def.primary,
  }));

  const signal = {
    name: SIGNAL_DEF.name,
    kind: SIGNAL_DEF.kind,
    blurb: SIGNAL_DEF.blurb,
    x: SIGNAL_DEF.x,
    y: SIGNAL_DEF.y,
    radius: 40,
    surveyed: false,
    revealed: false,
    surveyProgress: 0,
    primary: false,
    isSignal: true,
  };

  const starfield = [];
  for (let layer = 0; layer < 3; layer++) {
    const stars = [];
    const count = [150, 110, 70][layer];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng.range(0, WORLD.width),
        y: rng.range(0, WORLD.height),
        size: rng.range(0.6, 1.6 + layer * 0.5),
        twinkle: rng.range(0, Math.PI * 2),
      });
    }
    starfield.push({ parallax: [0.18, 0.42, 0.68][layer], alpha: [0.5, 0.75, 1][layer], stars });
  }

  const nebulae = [
    { x: 900, y: 700, radius: 620, color: "rgba(88, 60, 160, 0.20)" },
    { x: 4300, y: 2800, radius: 700, color: "rgba(24, 120, 140, 0.16)" },
    { x: 2600, y: 3200, radius: 560, color: "rgba(190, 90, 60, 0.13)" },
    { x: 4700, y: 1200, radius: 480, color: "rgba(120, 60, 140, 0.15)" },
  ];

  return {
    seed,
    star: { x: WORLD.starX, y: WORLD.starY, radius: WORLD.starRadius },
    planets,
    anomalies,
    signal,
    asteroids: placeAsteroidBelts(rng),
    starfield,
    nebulae,
  };
}

function allSurveySites(world) {
  return world.planets.concat(world.anomalies).concat([world.signal]);
}

function primarySites(world) {
  return allSurveySites(world).filter((site) => site.primary);
}

function surveyedPrimaryCount(world) {
  return primarySites(world).filter((site) => site.surveyed).length;
}

function siteSurveyYield(site, rng) {
  const table = SITE_VALUES[site.kind] || SITE_VALUES.planet;
  return {
    ore: rng.intIn(table.ore[0], table.ore[1]),
    ice: rng.intIn(table.ice[0], table.ice[1]),
    data: rng.intIn(table.data[0], table.data[1]),
  };
}
