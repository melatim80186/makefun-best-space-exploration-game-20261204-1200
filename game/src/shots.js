// STARWARD SURVEY — staged screenshot scenes.
// One job: put the game into a fixed, reproducible state for each
// screenshot — title, mid-play action, discovery moment, survey
// complete — always on the same seeded map. Used only when the page
// is opened with ?shot=<name>; normal play never calls this file.

function stageScene(name, state) {
  if (name === "title") return stageTitleScene(state);
  if (name === "action") return stageActionScene(state);
  if (name === "discovery") return stageDiscoveryScene(state);
  if (name === "complete") return stageCompleteScene(state);
  return false;
}

function seedLogEntry(state, stamp, text) {
  state.log.push({ text: stamp + " — " + text });
  if (state.log.length > 40) state.log.shift();
}

function stageTitleScene(state) {
  resetGame(state);
  state.mode = "title";
  showOverlay("title-screen");
  updateHud(state);
  return true;
}

function stageActionScene(state) {
  resetGame(state);
  state.mode = "playing";
  state.staged = true;

  const mirell = state.world.planets[2];
  state.ship.x = mirell.x - 300;
  state.ship.y = mirell.y + 150;
  state.ship.angle = Math.atan2(mirell.y - state.ship.y, mirell.x - state.ship.x);
  state.ship.vx = 24;
  state.ship.vy = -10;
  state.ship.thrusting = true;
  state.ship.flame = 1;
  state.ship.trail = [];
  const trailDx = Math.cos(state.ship.angle);
  const trailDy = Math.sin(state.ship.angle);
  for (let i = 0; i < 20; i++) {
    state.ship.trail.push({ x: state.ship.x - trailDx * i * 9, y: state.ship.y - trailDy * i * 9 });
  }

  // Two sites already surveyed, a third mid-survey, a scan ring out.
  const vessa = state.world.planets[0];
  const tallow = state.world.planets[1];
  vessa.surveyed = true;
  tallow.surveyed = true;
  mirell.surveyProgress = 0.45;
  state.surveyTarget = mirell;
  state.surveyedCount = 2;
  state.totalSurveyed = 2;

  state.fuel = 76;
  state.timeLeft = 521;
  state.resources = { ore: 38, ice: 14, data: 2 };
  state.scanner.pulseActive = true;
  state.scanner.pulseRadius = 330;

  seedLogEntry(state, "T+01:12", "Surveyed Vessa: +28 ore, +3 ice, +2 data.");
  seedLogEntry(state, "T+01:12", "Hint: richer ground near Tallow — bearing 042° from here.");
  seedLogEntry(state, "T+02:47", "Surveyed Tallow: +31 ore, +5 ice, +1 data.");
  seedLogEntry(state, "T+02:47", "Hint: richer ground near Mirell — bearing 118° from here.");
  seedLogEntry(state, "T+03:19", "Scan pulse out — 3 sites within range.");

  hideOverlays();
  renderLog(state);
  updateHud(state);
  drawMinimap(state);
  return true;
}

function stageDiscoveryScene(state) {
  resetGame(state);
  state.mode = "playing";
  state.staged = true;

  const kestrel = state.world.planets[3];
  state.ship.x = kestrel.x - 200;
  state.ship.y = kestrel.y + 40;
  state.ship.angle = Math.atan2(kestrel.y - state.ship.y, kestrel.x - state.ship.x);
  state.ship.vx = 18;
  state.ship.vy = -8;
  state.ship.thrusting = true;
  state.ship.flame = 1;
  state.ship.trail = [];
  const trailDx = Math.cos(state.ship.angle);
  const trailDy = Math.sin(state.ship.angle);
  for (let i = 0; i < 20; i++) {
    state.ship.trail.push({ x: state.ship.x - trailDx * i * 9, y: state.ship.y - trailDy * i * 9 });
  }

  for (const idx of [0, 1, 2]) state.world.planets[idx].surveyed = true;
  kestrel.surveyed = true;
  const wreck = state.world.anomalies[0];
  wreck.surveyed = true;
  wreck.revealed = true;
  state.surveyedCount = 4;
  state.totalSurveyed = 5;

  state.fuel = 58;
  state.timeLeft = 402;
  state.resources = { ore: 74, ice: 22, data: 6 };
  state.scanner.pulseActive = true;
  state.scanner.pulseRadius = 430;

  seedLogEntry(state, "T+01:12", "Surveyed Vessa: +28 ore, +3 ice, +2 data.");
  seedLogEntry(state, "T+02:47", "Surveyed Tallow: +31 ore, +5 ice, +1 data.");
  seedLogEntry(state, "T+04:05", "Surveyed Mirell: +35 ore, +6 ice, +2 data.");
  seedLogEntry(state, "T+05:31", "Surveyed SS Meridian Wreck: +12 ore, +2 ice, +4 data.");
  seedLogEntry(state, "T+06:18", "Surveyed Kestrel: +41 ore, +4 ice, +3 data.");
  seedLogEntry(state, "T+06:18", "Hint: richer ground near Ivo — bearing 301° from here.");

  hideOverlays();
  renderLog(state);
  updateHud(state);
  drawMinimap(state);
  showDiscoveryBanner(kestrel, { ore: 41, ice: 4, data: 3 });
  return true;
}

function stageCompleteScene(state) {
  resetGame(state);
  state.mode = "ended";
  state.staged = true;
  state.won = true;
  state.signalFound = true;
  state.endReason = "complete";

  for (const planet of state.world.planets) planet.surveyed = true;
  state.world.anomalies[0].surveyed = true;
  state.world.anomalies[0].revealed = true;
  state.world.anomalies[1].surveyed = true;
  state.world.anomalies[1].revealed = true;
  state.world.anomalies[4].surveyed = true;
  state.world.anomalies[4].revealed = true;
  state.world.signal.surveyed = true;
  state.world.signal.revealed = true;
  state.surveyedCount = 8;
  state.totalSurveyed = 12;

  state.fuel = 41;
  state.timeLeft = 143;
  state.resources = { ore: 186, ice: 74, data: 21 };

  seedLogEntry(state, "T+08:52", "Surveyed Nadir: +33 ore, +2 ice, +2 data.");
  seedLogEntry(state, "T+09:20", "Triangulated! The Ember Signal lies at the far edge — bearing east.");
  seedLogEntry(state, "T+09:41", "Surveyed The Ember Signal: +52 ore, +4 ice, +10 data.");
  seedLogEntry(state, "T+09:41", "THE EMBER SIGNAL decoded. Survey complete.");

  renderLog(state);
  updateHud(state);
  drawMinimap(state);
  fillEndScreen(
    state,
    "★ SURVEY COMPLETE ★",
    "All eight primary sites surveyed and the Ember Signal decoded before the window closed. The Ember Reach is charted — every planet, every wreck, every whisper logged."
  );
  showOverlay("end-screen");
  return true;
}
