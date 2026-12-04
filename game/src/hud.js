// STARWARD SURVEY — heads-up display, findings log and minimap.
// One job: keep every DOM panel honest — fuel, clock, resources,
// objectives, the log of what was found, and the little map. The
// canvas never touches these; this file owns them all.

function hudElement(id) {
  return document.getElementById(id);
}

function addLogEntry(state, text) {
  state.log.push({ text });
  if (state.log.length > 40) state.log.shift();
  renderLog(state);
}

function renderLog(state) {
  const list = hudElement("log-list");
  if (!list) return;
  // Show the last five entries whole; the panel never scrolls, so no
  // entry is ever clipped mid-line at the top.
  const recent = state.log.slice(-5);
  list.innerHTML = "";
  for (const entry of recent) {
    const line = document.createElement("div");
    line.className = "log-line";
    line.textContent = entry.text;
    list.appendChild(line);
  }
}

function formatClock(secondsLeft) {
  const s = Math.max(0, Math.ceil(secondsLeft));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return mm + ":" + ss;
}

function updateHud(state) {
  const fuelBar = hudElement("fuel-fill");
  if (fuelBar) {
    fuelBar.style.width = Math.max(0, state.fuel) + "%";
    fuelBar.className = "bar-fill" + (state.fuel < 25 ? " low" : "");
  }
  const fuelText = hudElement("fuel-text");
  if (fuelText) fuelText.textContent = "FUEL " + Math.round(state.fuel) + "%";

  const hullBar = hudElement("hull-fill");
  if (hullBar) hullBar.style.width = Math.max(0, state.ship.hull) + "%";
  const hullText = hudElement("hull-text");
  if (hullText) hullText.textContent = "HULL " + Math.round(state.ship.hull) + "%";

  const clock = hudElement("clock-text");
  if (clock) {
    clock.textContent = "T-" + formatClock(state.timeLeft);
    clock.className = state.timeLeft < 120 ? "clock low" : "clock";
  }

  const ore = hudElement("res-ore");
  if (ore) ore.textContent = String(state.resources.ore);
  const ice = hudElement("res-ice");
  if (ice) ice.textContent = String(state.resources.ice);
  const data = hudElement("res-data");
  if (data) data.textContent = String(state.resources.data);

  const objective = hudElement("objective-text");
  if (objective) {
    const done = state.surveyedCount;
    const total = MISSION.primarySitesToSurvey;
    let line = "Survey primary sites: " + done + "/" + total;
    if (state.world.signal.revealed && !state.signalFound) {
      line += "  •  EMBER SIGNAL REVEALED — far east edge";
    } else if (!state.world.signal.revealed) {
      line += "  •  Signal locked — survey " + MISSION.signalRevealAfter + " sites to triangulate";
    } else if (state.signalFound) {
      line += "  •  EMBER SIGNAL FOUND";
    }
    objective.textContent = line;
  }

  const scanBtn = hudElement("scan-btn");
  if (scanBtn) {
    const cooling = state.scanner.cooldownLeft > 0;
    scanBtn.disabled = cooling;
    scanBtn.textContent = cooling
      ? "SCAN … " + state.scanner.cooldownLeft.toFixed(1) + "s"
      : "◉ SCAN  [E]";
  }

  const refuel = hudElement("refuel-note");
  if (refuel) {
    refuel.style.display = state.nearStation ? "block" : "none";
  }
}

function drawMinimap(state) {
  const canvas = hudElement("minimap");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const scaleX = w / WORLD.width;
  const scaleY = h / WORLD.height;
  ctx.fillStyle = "rgba(4, 8, 20, 0.85)";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#ffb054";
  ctx.beginPath();
  ctx.arc(state.world.star.x * scaleX, state.world.star.y * scaleY, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const planet of state.world.planets) {
    ctx.fillStyle = planet.surveyed ? "#7dffa8" : planet.color;
    ctx.beginPath();
    ctx.arc(planet.x * scaleX, planet.y * scaleY, planet.surveyed ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const site of state.world.anomalies) {
    if (!site.revealed && !site.surveyed) continue;
    ctx.fillStyle = site.surveyed ? "#7dffa8" : "#ffd76a";
    ctx.fillRect(site.x * scaleX - 2, site.y * scaleY - 2, 4, 4);
  }
  if (state.world.signal.revealed) {
    ctx.fillStyle = "#ff5ca8";
    ctx.beginPath();
    ctx.arc(state.world.signal.x * scaleX, state.world.signal.y * scaleY, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.ship.navTarget) {
    ctx.strokeStyle = "#ffd76a";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(state.ship.navTarget.x * scaleX, state.ship.navTarget.y * scaleY, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The ship, bright and unmistakable.
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(state.ship.x * scaleX, state.ship.y * scaleY, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
}

let bannerTimer = null;

function showDiscoveryBanner(site, haul) {
  const banner = hudElement("banner");
  const title = hudElement("banner-title");
  const sub = hudElement("banner-sub");
  if (!banner || !title || !sub) return;
  title.textContent = site.isSignal ? "✦ THE EMBER SIGNAL FOUND ✦" : "SURVEYED — " + site.name.toUpperCase();
  sub.textContent = "+" + haul.ore + " ore  •  +" + haul.ice + " ice  •  +" + haul.data + " data cores";
  banner.classList.add("show");
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => banner.classList.remove("show"), 3600);
}

function showOverlay(id) {
  for (const name of ["title-screen", "pause-screen", "end-screen"]) {
    const el = hudElement(name);
    if (el) el.style.display = name === id ? "flex" : "none";
  }
}

function hideOverlays() {
  showOverlay("");
}

function fillEndScreen(state, heading, lines) {
  const title = hudElement("end-title");
  const body = hudElement("end-body");
  const stats = hudElement("end-stats");
  if (title) title.textContent = heading;
  if (body) body.textContent = lines;
  if (stats) {
    const score = computeScore(state);
    stats.textContent =
      "Sites surveyed: " + state.totalSurveyed +
      "   •   Ore " + state.resources.ore +
      "   •   Ice " + state.resources.ice +
      "   •   Data " + state.resources.data +
      "   •   SCORE " + score;
  }
}

function computeScore(state) {
  const r = state.resources;
  let score = r.ore * SCORE_VALUES.perOre + r.ice * SCORE_VALUES.perIce + r.data * SCORE_VALUES.perData;
  score += state.totalSurveyed * SCORE_VALUES.perSite;
  if (state.signalFound) score += SCORE_VALUES.signalBonus;
  if (state.won) score += Math.round(state.timeLeft) * SCORE_VALUES.perSecondLeft;
  return score;
}
