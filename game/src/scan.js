// STARWARD SURVEY — scanning and surveying.
// One job: the scan pulse that reveals nearby sites, and the hold-still
// survey that turns a site into resources and a log entry. No drawing.

function createScanner() {
  return {
    pulseRadius: 0,
    pulseActive: false,
    cooldownLeft: 0,
  };
}

function fireScan(scanner) {
  if (scanner.cooldownLeft > 0 || scanner.pulseActive) return false;
  scanner.pulseActive = true;
  scanner.pulseRadius = 0;
  scanner.cooldownLeft = SCAN_TUNING.cooldownSeconds;
  return true;
}

function updateScan(scanner, dt, world, ship, nowSeconds) {
  if (scanner.cooldownLeft > 0) scanner.cooldownLeft -= dt;
  if (!scanner.pulseActive) return;
  scanner.pulseRadius += SCAN_TUNING.expandSpeed * dt;
  // Anything the ring passes gets revealed with its name and distance.
  for (const site of allSurveySites(world)) {
    if (site.revealed) continue;
    const dist = Math.hypot(site.x - ship.x, site.y - ship.y);
    if (dist <= scanner.pulseRadius) {
      site.revealed = true;
      site.revealedUntil = nowSeconds + SCAN_TUNING.revealSeconds;
    }
  }
  if (scanner.pulseRadius >= SCAN_TUNING.maxRange) scanner.pulseActive = false;
}

function nearestSurveyableSite(world, ship) {
  let best = null;
  let bestDist = Infinity;
  for (const site of allSurveySites(world)) {
    if (site.surveyed) continue;
    if (site.isSignal && !site.revealed) continue;
    const reach = site.radius + SURVEY_TUNING.rangeBonus;
    const dist = Math.hypot(site.x - ship.x, site.y - ship.y);
    if (dist <= reach && dist < bestDist) {
      best = site;
      bestDist = dist;
    }
  }
  return best;
}

function updateSurvey(world, ship, dt, state) {
  // Hold near a site to survey it; drifting away bleeds progress.
  const target = nearestSurveyableSite(world, ship);
  for (const site of allSurveySites(world)) {
    if (site === target) {
      site.surveyProgress += dt / SURVEY_TUNING.secondsToSurvey;
      if (site.surveyProgress >= 1) {
        completeSurvey(site, state);
      }
    } else if (!site.surveyed && site.surveyProgress > 0) {
      site.surveyProgress = Math.max(0, site.surveyProgress - SURVEY_TUNING.decayPerSecond * dt);
    }
  }
  return target;
}

function completeSurvey(site, state) {
  site.surveyed = true;
  site.surveyProgress = 0;
  const rng = makeSeededRandom(WORLD_SEED + hashSeed(site.name));
  const haul = siteSurveyYield(site, rng);
  state.resources.ore += haul.ore;
  state.resources.ice += haul.ice;
  state.resources.data += haul.data;
  if (site.kind === "comet") {
    state.fuel = Math.min(FUEL_TUNING.max, state.fuel + FUEL_TUNING.iceSurveyBonus);
  }
  state.surveyedCount = surveyedPrimaryCount(state.world);
  state.totalSurveyed += 1;

  const stamp = missionClockText(state);
  addLogEntry(state, stamp + " — Surveyed " + site.name + ": +" + haul.ore + " ore, +" + haul.ice + " ice, +" + haul.data + " data.");

  // Discoveries change the next move: point at the richest unsurveyed site.
  const hint = nextSiteHint(state.world, site);
  if (hint) addLogEntry(state, stamp + " — Hint: " + hint);

  if (site.isSignal) {
    state.signalFound = true;
    addLogEntry(state, stamp + " — THE EMBER SIGNAL decoded. Survey complete.");
  } else if (state.surveyedCount >= MISSION.signalRevealAfter && !state.world.signal.revealed) {
    state.world.signal.revealed = true;
    state.world.signal.revealedUntil = Infinity;
    addLogEntry(state, stamp + " — Triangulated! The Ember Signal lies at the far edge — bearing east.");
  }

  showDiscoveryBanner(site, haul);
  playSurveyChime();
}

function nextSiteHint(world, justSurveyed) {
  // The richest unsurveyed site further out than the one just finished.
  const justDist = Math.hypot(justSurveyed.x - WORLD.starX, justSurveyed.y - WORLD.starY);
  let best = null;
  let bestScore = -1;
  for (const site of allSurveySites(world)) {
    if (site.surveyed || site === justSurveyed) continue;
    const dist = Math.hypot(site.x - WORLD.starX, site.y - WORLD.starY);
    const richness = site.isSignal ? 100 : site.primary ? 40 : 25;
    const score = richness + (dist > justDist ? 30 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = site;
    }
  }
  if (!best) return null;
  const bearing = Math.round(((Math.atan2(best.y - justSurveyed.y, best.x - justSurveyed.x) * 180) / Math.PI + 360) % 360);
  const direction = best.isSignal
    ? "the Ember Signal waits at the far edge"
    : "richer ground near " + best.name;
  return direction + " — bearing " + String(bearing).padStart(3, "0") + "° from here.";
}

function missionClockText(state) {
  // Log stamps use mission elapsed time, counting up from launch.
  const elapsed = Math.max(0, MISSION.durationSeconds - state.timeLeft);
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(Math.floor(elapsed % 60)).padStart(2, "0");
  return "T+" + mm + ":" + ss;
}
