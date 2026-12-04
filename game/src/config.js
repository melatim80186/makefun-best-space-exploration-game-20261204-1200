// STARWARD SURVEY — tuning constants.
// One job: every number the game balances on lives here, so a balance
// change never means hunting through the physics or the renderer.

const GAME_TITLE = "STARWARD SURVEY";
const GAME_SUBTITLE = "A survey of the Ember Reach";
const WORLD_SEED = 20261204;

const WORLD = {
  width: 5200,
  height: 3600,
  starX: 2600,
  starY: 1800,
  starRadius: 150,
};

const VIEW = {
  width: 1280,
  height: 720,
};

const MISSION = {
  // Twelve-minute survey window, counted down while playing.
  durationSeconds: 720,
  // Primary sites that must be surveyed before the signal counts.
  primarySitesToSurvey: 8,
  // The Ember Signal reveals itself once this many primary sites are done.
  signalRevealAfter: 6,
};

const SHIP_TUNING = {
  startX: 2600,
  startY: 2350,
  startAngle: -Math.PI / 2,
  thrustAccel: 150,
  maxSpeed: 330,
  turnRate: 3.4,
  dragPerSecond: 0.10,
  brakeDecel: 190,
  radius: 13,
  trailLength: 26,
};

const FUEL_TUNING = {
  max: 100,
  start: 100,
  thrustBurnPerSecond: 3.0,
  brakeBurnPerSecond: 1.0,
  idleBurnPerSecond: 0.05,
  stationRefillPerSecond: 30,
  stationRangeBonus: 110,
  // Ice surveyed from a comet tops the tank up a little.
  iceSurveyBonus: 18,
};

const HULL_TUNING = {
  max: 100,
  asteroidHitDamage: 12,
  asteroidBounce: 170,
  // Brief grace after a hit so one rock cannot shred the hull.
  invulnerableSeconds: 1.2,
};

const SCAN_TUNING = {
  maxRange: 760,
  expandSpeed: 620,
  revealSeconds: 9,
  cooldownSeconds: 3,
};

const SURVEY_TUNING = {
  // Seconds holding station near a site to finish its survey.
  secondsToSurvey: 2.5,
  rangeBonus: 80,
  // Progress bleeds away slowly when the ship drifts out of range.
  decayPerSecond: 0.35,
};

const SITE_VALUES = {
  planet: { ore: [22, 42], ice: [0, 6], data: [1, 3] },
  wreck: { ore: [8, 16], ice: [0, 4], data: [3, 5] },
  comet: { ore: [0, 6], ice: [22, 30], data: [0, 2] },
  array: { ore: [0, 8], ice: [0, 4], data: [4, 6] },
  probe: { ore: [6, 12], ice: [0, 4], data: [3, 5] },
  reef: { ore: [26, 38], ice: [4, 10], data: [1, 3] },
  signal: { ore: [45, 60], ice: [0, 8], data: [8, 12] },
};

const SCORE_VALUES = {
  perOre: 10,
  perIce: 5,
  perData: 50,
  perSite: 100,
  signalBonus: 500,
  perSecondLeft: 2,
};
