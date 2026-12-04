// STARWARD SURVEY — main loop and state machine.
// One job: own the game state, run the frame loop, wire keyboard and
// mouse to the ship, and decide when the survey is won or lost.

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

function createGameState() {
  return {
    mode: "title",
    world: buildEmberReach(WORLD_SEED),
    ship: createShip(),
    scanner: createScanner(),
    input: createInputState(),
    fuel: FUEL_TUNING.max,
    timeLeft: MISSION.durationSeconds,
    resources: { ore: 0, ice: 0, data: 0 },
    log: [],
    surveyedCount: 0,
    totalSurveyed: 0,
    signalFound: false,
    won: false,
    endReason: "",
    surveyTarget: null,
    nearStation: false,
    nowSeconds: 0,
    staged: false,
    warnedLowFuel: false,
  };
}

const game = createGameState();

function resetGame(state) {
  state.world = buildEmberReach(WORLD_SEED);
  state.ship = createShip();
  state.scanner = createScanner();
  state.input = createInputState();
  state.fuel = FUEL_TUNING.max;
  state.timeLeft = MISSION.durationSeconds;
  state.resources = { ore: 0, ice: 0, data: 0 };
  state.log = [];
  state.surveyedCount = 0;
  state.totalSurveyed = 0;
  state.signalFound = false;
  state.won = false;
  state.endReason = "";
  state.surveyTarget = null;
  state.nearStation = false;
  state.staged = false;
  state.warnedLowFuel = false;
  hideOverlays();
  renderLog(state);
  updateHud(state);
}

function startGame() {
  resetGame(game);
  game.mode = "playing";
  hideOverlays();
  addLogEntry(game, "T+00:00 — Launch from Ember Prime. Survey window: 12:00. Good hunting, Surveyor.");
  ensureAudio();
}

function endGame(reason) {
  game.mode = "ended";
  game.endReason = reason;
  if (reason === "complete") {
    game.won = true;
    fillEndScreen(
      game,
      "★ SURVEY COMPLETE ★",
      "All eight primary sites surveyed and the Ember Signal decoded before the window closed. The Ember Reach is charted — every planet, every wreck, every whisper logged."
    );
  } else if (reason === "fuel") {
    fillEndScreen(
      game,
      "OUT OF FUEL",
      "The skiff drifts cold between the stars. The survey ends here — refuel at a station next time, or spend your ice wisely."
    );
  } else if (reason === "time") {
    fillEndScreen(
      game,
      "WINDOW CLOSED",
      "Twelve minutes, gone. The Ember Reach keeps its secrets for another surveyor — plan a tighter route next run."
    );
  } else {
    fillEndScreen(
      game,
      "HULL LOST",
      "The rocks of the Reach claimed the skiff. Surveyors fly the gaps between the belts, never through them."
    );
  }
  showOverlay("end-screen");
  updateHud(game);
}

function checkAsteroidHits(state, nowSeconds) {
  if (nowSeconds < state.ship.invulnerableUntil) return;
  for (const rock of state.world.asteroids) {
    const dist = Math.hypot(state.ship.x - rock.x, state.ship.y - rock.y);
    if (dist < rock.radius + SHIP_TUNING.radius) {
      bounceShipOffAsteroid(state.ship, rock);
      state.ship.invulnerableUntil = nowSeconds + HULL_TUNING.invulnerableSeconds;
      addLogEntry(state, missionClockText(state) + " — Hull impact! Asteroid strike, hull at " + Math.round(state.ship.hull) + "%.");
      playWarningBuzz();
      return;
    }
  }
}

function checkFuelStations(state, dt) {
  state.nearStation = false;
  for (const planet of state.world.planets) {
    if (!planet.station) continue;
    const dist = Math.hypot(state.ship.x - planet.x, state.ship.y - planet.y);
    if (dist < planet.radius + FUEL_TUNING.stationRangeBonus) {
      state.nearStation = true;
      state.fuel = Math.min(FUEL_TUNING.max, state.fuel + FUEL_TUNING.stationRefillPerSecond * dt);
      return;
    }
  }
}

function updatePlaying(state, dt) {
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    endGame("time");
    return;
  }

  if (state.input.scanQueued) {
    state.input.scanQueued = false;
    if (fireScan(state.scanner)) playScanBlip();
  }

  const phys = updateShip(state.ship, state.input, dt, state.nowSeconds);
  if (phys.burnedFuel) {
    const rate = state.input.thrust || state.ship.navTarget
      ? FUEL_TUNING.thrustBurnPerSecond
      : FUEL_TUNING.brakeBurnPerSecond;
    state.fuel -= rate * dt;
  } else {
    state.fuel -= FUEL_TUNING.idleBurnPerSecond * dt;
  }
  state.fuel = Math.max(0, state.fuel);

  checkFuelStations(state, dt);
  updateScan(state.scanner, dt, state.world, state.ship, state.nowSeconds);
  state.surveyTarget = updateSurvey(state.world, state.ship, dt, state);
  checkAsteroidHits(state, state.nowSeconds);

  if (state.fuel < 20 && !state.warnedLowFuel) {
    state.warnedLowFuel = true;
    addLogEntry(state, missionClockText(state) + " — WARNING: fuel below 20%. Nearest station: " + nearestStationName(state) + ".");
    playWarningBuzz();
  }

  if (state.ship.hull <= 0) {
    endGame("hull");
    return;
  }
  if (state.fuel <= 0 && shipSpeed(state.ship) < 12) {
    endGame("fuel");
    return;
  }
  if (state.signalFound && state.surveyedCount >= MISSION.primarySitesToSurvey) {
    endGame("complete");
  }
}

function nearestStationName(state) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of state.world.planets) {
    if (!planet.station) continue;
    const dist = Math.hypot(state.ship.x - planet.x, state.ship.y - planet.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = planet.name;
    }
  }
  return best || "none charted";
}

function bindKeyboard() {
  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === "a" || key === "arrowleft") game.input.left = true;
    if (key === "d" || key === "arrowright") game.input.right = true;
    if (key === "w" || key === "arrowup") game.input.thrust = true;
    if (key === "s" || key === "arrowdown") game.input.brake = true;
    if (key === "e") game.input.scanQueued = true;
    if (key === "p" || key === "escape") game.input.pauseQueued = true;
    if (key === "enter") game.input.startQueued = true;
    if (key === "r" && game.mode === "ended") startGame();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  });
  window.addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();
    if (key === "a" || key === "arrowleft") game.input.left = false;
    if (key === "d" || key === "arrowright") game.input.right = false;
    if (key === "w" || key === "arrowup") game.input.thrust = false;
    if (key === "s" || key === "arrowdown") game.input.brake = false;
  });
}

function bindMouse() {
  canvas.addEventListener("click", (event) => {
    if (game.mode === "title") {
      startGame();
      return;
    }
    if (game.mode !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clickX = (event.clientX - rect.left) * scaleX;
    const clickY = (event.clientY - rect.top) * scaleY;
    const camera = cameraFor(game.ship);
    game.ship.navTarget = { x: camera.x + clickX, y: camera.y + clickY };
    ensureAudio();
  });
  const scanBtn = document.getElementById("scan-btn");
  if (scanBtn) {
    scanBtn.addEventListener("click", () => {
      if (game.mode === "playing") {
        game.input.scanQueued = true;
        ensureAudio();
      }
    });
  }
  const launchBtn = document.getElementById("launch-btn");
  if (launchBtn) launchBtn.addEventListener("click", () => startGame());
  const resumeBtn = document.getElementById("resume-btn");
  if (resumeBtn) {
    resumeBtn.addEventListener("click", () => {
      game.mode = "playing";
      hideOverlays();
    });
  }
  const againBtn = document.getElementById("again-btn");
  if (againBtn) againBtn.addEventListener("click", () => startGame());
}

let lastFrameAt = 0;

function gameLoop(timestamp) {
  const dt = Math.min(0.05, lastFrameAt ? (timestamp - lastFrameAt) / 1000 : 0.016);
  lastFrameAt = timestamp;
  game.nowSeconds = timestamp / 1000;

  if (game.mode === "playing" && !game.staged) {
    updatePlaying(game, dt);
  } else if (game.mode === "title") {
    // Slow drift around the star behind the title screen.
    game.ship.angle += dt * 0.1;
    game.ship.x = WORLD.starX + Math.cos(game.nowSeconds * 0.05) * 700;
    game.ship.y = WORLD.starY + 550 + Math.sin(game.nowSeconds * 0.05) * 120;
  }

  if (game.input.pauseQueued) {
    game.input.pauseQueued = false;
    if (game.mode === "playing") {
      game.mode = "paused";
      showOverlay("pause-screen");
    } else if (game.mode === "paused") {
      game.mode = "playing";
      hideOverlays();
    }
  }
  if (game.input.startQueued) {
    game.input.startQueued = false;
    if (game.mode === "title" || game.mode === "ended") startGame();
  }

  drawWorldFrame(ctx, game, game.nowSeconds);
  updateHud(game);
  drawMinimap(game);
  requestAnimationFrame(gameLoop);
}

function bootFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get("shot");
  if (shot) {
    stageScene(shot, game);
  } else {
    showOverlay("title-screen");
    updateHud(game);
  }
  requestAnimationFrame(gameLoop);
}

bindKeyboard();
bindMouse();
bootFromQuery();
