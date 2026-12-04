// STARWARD SURVEY — canvas drawing of the Ember Reach.
// One job: turn the world, the ship and the scan into pixels — space,
// planets that read as places, a ship you can recognise, and effects
// that show thrust, drift and discovery. No game logic here.

function cameraFor(ship) {
  const x = Math.max(VIEW.width / 2, Math.min(WORLD.width - VIEW.width / 2, ship.x));
  const y = Math.max(VIEW.height / 2, Math.min(WORLD.height - VIEW.height / 2, ship.y));
  return { x: x - VIEW.width / 2, y: y - VIEW.height / 2 };
}

function drawSpaceBackdrop(ctx, camera, world, nowSeconds) {
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  bg.addColorStop(0, "#04060f");
  bg.addColorStop(0.55, "#070a18");
  bg.addColorStop(1, "#0a0616");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Soft nebula washes, fixed to the world so they drift with the camera.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const neb of world.nebulae) {
    const sx = neb.x - camera.x;
    const sy = neb.y - camera.y;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, neb.radius);
    g.addColorStop(0, neb.color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(sx - neb.radius, sy - neb.radius, neb.radius * 2, neb.radius * 2);
  }
  ctx.restore();

  // Parallax starfield: three layers that move at different rates.
  // Stars tile across the viewport so the sky stays equally dense
  // wherever the camera flies.
  for (const layer of world.starfield) {
    ctx.save();
    ctx.globalAlpha = layer.alpha;
    for (const star of layer.stars) {
      const sx = star.x - camera.x * layer.parallax;
      const sy = star.y - camera.y * layer.parallax;
      const wrappedX = (((sx % (VIEW.width + 40)) + (VIEW.width + 40)) % (VIEW.width + 40)) - 20;
      const wrappedY = (((sy % (VIEW.height + 40)) + (VIEW.height + 40)) % (VIEW.height + 40)) - 20;
      if (wrappedX < -4 || wrappedX > VIEW.width + 4 || wrappedY < -4 || wrappedY > VIEW.height + 4) continue;
      const twinkle = 0.75 + 0.25 * Math.sin(nowSeconds * 1.7 + star.twinkle);
      ctx.globalAlpha = layer.alpha * twinkle;
      ctx.fillStyle = "#dfe8ff";
      ctx.fillRect(wrappedX, wrappedY, star.size, star.size);
    }
    ctx.restore();
  }
}

function drawStar(ctx, camera, world, nowSeconds) {
  const sx = world.star.x - camera.x;
  const sy = world.star.y - camera.y;
  const r = world.star.radius;
  ctx.save();
  const glow = ctx.createRadialGradient(sx, sy, r * 0.4, sx, sy, r * 3.2);
  glow.addColorStop(0, "rgba(255, 176, 84, 0.55)");
  glow.addColorStop(0.45, "rgba(255, 120, 40, 0.16)");
  glow.addColorStop(1, "rgba(255, 120, 40, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sx - r * 3.2, sy - r * 3.2, r * 6.4, r * 6.4);
  const body = ctx.createRadialGradient(sx - r * 0.25, sy - r * 0.25, r * 0.1, sx, sy, r);
  body.addColorStop(0, "#fff3c4");
  body.addColorStop(0.55, "#ffb054");
  body.addColorStop(1, "#e86a1e");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 220, 160, 0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#ffe9b0";
  ctx.font = "600 15px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("EMBER PRIME", sx, sy + r + 26);
  ctx.restore();
}

function drawPlanet(ctx, camera, planet, nowSeconds) {
  const sx = planet.x - camera.x;
  const sy = planet.y - camera.y;
  if (sx < -planet.radius - 160 || sx > VIEW.width + planet.radius + 160 ||
      sy < -planet.radius - 160 || sy > VIEW.height + planet.radius + 160) return;
  const r = planet.radius;
  ctx.save();

  if (planet.detail === "ring") {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.35);
    ctx.strokeStyle = "rgba(224, 178, 110, 0.75)";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.75, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(224, 178, 110, 0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.95, r * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const body = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.35, r * 0.15, sx, sy, r);
  body.addColorStop(0, planet.color);
  body.addColorStop(1, planet.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();

  if (planet.detail === "craters") {
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    for (const [cx, cy, cr] of [[-0.3, 0.2, 0.22], [0.25, -0.3, 0.16], [0.1, 0.35, 0.13], [-0.45, -0.35, 0.12]]) {
      ctx.beginPath();
      ctx.arc(sx + cx * r, sy + cy * r, cr * r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (planet.detail === "clouds") {
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    for (const [cx, cy, w] of [[-0.25, -0.2, 0.9], [0.3, 0.25, 0.7], [0.05, -0.45, 0.55]]) {
      ctx.beginPath();
      ctx.ellipse(sx + cx * r, sy + cy * r, w * r * 0.5, r * 0.14, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (planet.detail === "lava") {
    ctx.strokeStyle = "rgba(255, 120, 50, 0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - r * 0.6, sy + r * 0.1);
    ctx.quadraticCurveTo(sx, sy - r * 0.35, sx + r * 0.55, sy + r * 0.25);
    ctx.moveTo(sx - r * 0.4, sy + r * 0.5);
    ctx.quadraticCurveTo(sx + r * 0.1, sy + r * 0.2, sx + r * 0.45, sy + r * 0.55);
    ctx.stroke();
  }
  if (planet.detail === "cracks") {
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx - r * 0.7, sy - r * 0.2);
    ctx.lineTo(sx - r * 0.1, sy + r * 0.1);
    ctx.lineTo(sx + r * 0.6, sy - r * 0.3);
    ctx.stroke();
  }
  if (planet.detail === "moon") {
    const mx = sx + Math.cos(nowSeconds * 0.25) * (r + 42);
    const my = sy + Math.sin(nowSeconds * 0.25) * (r + 42) * 0.6;
    ctx.fillStyle = "#cfc8b8";
    ctx.beginPath();
    ctx.arc(mx, my, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.arc(mx - 3, my - 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = planet.surveyed ? "rgba(120, 255, 170, 0.9)" : "rgba(255,255,255,0.28)";
  ctx.lineWidth = planet.surveyed ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.stroke();

  if (planet.station) {
    ctx.fillStyle = "#ffd76a";
    ctx.font = "700 12px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⛽ FUEL STATION", sx, sy + r + 22);
  }

  drawSiteLabel(ctx, sx, sy - r - 12, planet.name, planet.surveyed);
  ctx.restore();
}

function drawSiteLabel(ctx, x, y, name, surveyed) {
  ctx.font = "600 14px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(2, 4, 12, 0.85)";
  ctx.strokeText(name, x, y);
  ctx.fillStyle = surveyed ? "#7dffa8" : "#eaf2ff";
  ctx.fillText(name, x, y);
  if (surveyed) {
    ctx.font = "600 11px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#7dffa8";
    ctx.fillText("✓ SURVEYED", x, y - 16);
  }
}

function drawAnomaly(ctx, camera, site, nowSeconds) {
  const sx = site.x - camera.x;
  const sy = site.y - camera.y;
  if (sx < -120 || sx > VIEW.width + 120 || sy < -120 || sy > VIEW.height + 120) return;
  ctx.save();
  ctx.translate(sx, sy);

  if (site.kind === "wreck") {
    ctx.rotate(-0.5);
    ctx.fillStyle = "#7d8aa0";
    ctx.fillRect(-26, -8, 52, 16);
    ctx.fillStyle = "#4d5a6e";
    ctx.fillRect(-34, -4, 12, 8);
    ctx.fillRect(22, -12, 10, 24);
    ctx.fillStyle = "#ffb054";
    ctx.beginPath();
    ctx.arc(8, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#9aa7ba";
    ctx.fillRect(-40, 18, 8, 5);
    ctx.fillRect(30, 16, 7, 4);
  } else if (site.kind === "comet") {
    const tail = 0.75 + 0.25 * Math.sin(nowSeconds * 2);
    const grad = ctx.createLinearGradient(0, 0, -90 * tail, 0);
    grad.addColorStop(0, "rgba(190, 235, 255, 0.7)");
    grad.addColorStop(1, "rgba(190, 235, 255, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(-90 * tail, 0);
    ctx.lineTo(-6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#d8f2ff";
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8fc8e0";
    ctx.beginPath();
    ctx.arc(-3, -3, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.kind === "array") {
    ctx.strokeStyle = "#9fb4d8";
    ctx.lineWidth = 3;
    for (const dx of [-20, 0, 20]) {
      ctx.beginPath();
      ctx.moveTo(dx, 10);
      ctx.lineTo(dx, -8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(dx, -12, 9, Math.PI, 0);
      ctx.stroke();
    }
    const blink = Math.sin(nowSeconds * 3) > 0;
    ctx.fillStyle = blink ? "#ff5d5d" : "#7d2a2a";
    ctx.beginPath();
    ctx.arc(0, -26, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.kind === "probe") {
    ctx.rotate(0.7);
    ctx.fillStyle = "#b8a06a";
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-12, -9);
    ctx.lineTo(-12, 9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#d8c890";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-30, 0);
    ctx.stroke();
    ctx.fillStyle = "#6e6258";
    ctx.beginPath();
    ctx.arc(4, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.kind === "reef") {
    ctx.fillStyle = "#8fe8ff";
    for (const [dx, h, tilt] of [[-22, 26, -0.3], [-6, 38, 0.1], [12, 30, 0.35], [26, 18, -0.15]]) {
      ctx.save();
      ctx.translate(dx, 10);
      ctx.rotate(tilt);
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(0, -h);
      ctx.lineTo(6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = "rgba(143, 232, 255, 0.35)";
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.kind === "signal") {
    const pulse = (nowSeconds % 1.6) / 1.6;
    ctx.strokeStyle = "rgba(255, 92, 168, " + (1 - pulse) + ")";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 14 + pulse * 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ff5ca8";
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd7ea";
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  if (site.revealed || site.surveyed) {
    ctx.save();
    ctx.strokeStyle = site.surveyed ? "rgba(125, 255, 168, 0.9)" : "rgba(255, 214, 106, 0.85)";
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, site.radius + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    drawSiteLabel(ctx, sx, sy - site.radius - 22, site.name, site.surveyed);
  }
}

function drawAsteroids(ctx, camera, world, nowSeconds) {
  ctx.save();
  for (const rock of world.asteroids) {
    const sx = rock.x - camera.x;
    const sy = rock.y - camera.y;
    if (sx < -30 || sx > VIEW.width + 30 || sy < -30 || sy > VIEW.height + 30) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rock.spin * nowSeconds);
    ctx.fillStyle = rock.shade;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const rr = rock.radius * (0.8 + 0.25 * Math.sin(i * 2.7));
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawShip(ctx, camera, ship, nowSeconds) {
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;

  // Drift trail: a fading ribbon behind the ship.
  if (ship.trail.length > 1) {
    ctx.save();
    for (let i = 1; i < ship.trail.length; i++) {
      const p0 = ship.trail[i - 1];
      const p1 = ship.trail[i];
      ctx.strokeStyle = "rgba(120, 190, 255, " + (0.35 * (i / ship.trail.length)) + ")";
      ctx.lineWidth = 1 + 2.5 * (i / ship.trail.length);
      ctx.beginPath();
      ctx.moveTo(p0.x - camera.x, p0.y - camera.y);
      ctx.lineTo(p1.x - camera.x, p1.y - camera.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);

  // Engine flame, swelling with thrust.
  if (ship.flame > 0.03) {
    const flicker = 0.85 + 0.3 * Math.sin(nowSeconds * 31);
    const flameLen = (16 + 22 * ship.flame) * flicker;
    const grad = ctx.createLinearGradient(-12, 0, -12 - flameLen, 0);
    grad.addColorStop(0, "rgba(255, 214, 106, 0.95)");
    grad.addColorStop(0.5, "rgba(255, 120, 50, 0.8)");
    grad.addColorStop(1, "rgba(255, 60, 20, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-12 - flameLen, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
  }

  // The skiff: a recognisable triangular hull with swept wings.
  ctx.fillStyle = "#e8eef7";
  ctx.strokeStyle = "#5a6a84";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#2f6fb8";
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-4, -5);
  ctx.lineTo(-4, 5);
  ctx.closePath();
  ctx.fill();
  // Cockpit glint.
  ctx.fillStyle = "#7fd4ff";
  ctx.beginPath();
  ctx.arc(7, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Brief shield shimmer right after an asteroid hit.
  if (nowSeconds < ship.invulnerableUntil) {
    ctx.save();
    ctx.strokeStyle = "rgba(255, 120, 90, 0.8)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, SHIP_TUNING.radius + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawScanPulse(ctx, camera, scanner, ship) {
  if (!scanner.pulseActive) return;
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;
  const fade = Math.max(0, 1 - scanner.pulseRadius / SCAN_TUNING.maxRange);
  ctx.save();
  ctx.strokeStyle = "rgba(120, 220, 255, " + (0.9 * fade) + ")";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sx, sy, scanner.pulseRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(120, 220, 255, " + (0.35 * fade) + ")";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(sx, sy, Math.max(0, scanner.pulseRadius - 14), 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(190, 235, 255, " + (0.9 * fade) + ")";
  ctx.font = "600 13px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SCAN " + Math.round(scanner.pulseRadius) + "m", sx, sy - scanner.pulseRadius - 10);
  ctx.restore();
}

function drawNavMarker(ctx, camera, ship) {
  if (!ship.navTarget) return;
  const tx = ship.navTarget.x - camera.x;
  const ty = ship.navTarget.y - camera.y;
  ctx.save();
  ctx.strokeStyle = "rgba(255, 214, 106, 0.9)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(tx, ty, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tx - 18, ty);
  ctx.lineTo(tx - 6, ty);
  ctx.moveTo(tx + 6, ty);
  ctx.lineTo(tx + 18, ty);
  ctx.moveTo(tx, ty - 18);
  ctx.lineTo(tx, ty - 6);
  ctx.moveTo(tx, ty + 6);
  ctx.lineTo(tx, ty + 18);
  ctx.stroke();
  ctx.restore();
}

function drawSurveyRing(ctx, camera, target) {
  if (!target || target.surveyProgress <= 0) return;
  const sx = target.x - camera.x;
  const sy = target.y - camera.y;
  const r = target.radius + 26;
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.25)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#7dffa8";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(sx, sy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * target.surveyProgress);
  ctx.stroke();
  ctx.fillStyle = "#7dffa8";
  ctx.font = "700 13px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SURVEYING " + target.name.toUpperCase() + " " + Math.round(target.surveyProgress * 100) + "%", sx, sy - r - 8);
  ctx.restore();
}

function drawWorldFrame(ctx, game, nowSeconds) {
  const camera = cameraFor(game.ship);
  drawSpaceBackdrop(ctx, camera, game.world, nowSeconds);
  drawStar(ctx, camera, game.world, nowSeconds);
  drawAsteroids(ctx, camera, game.world, nowSeconds);
  for (const planet of game.world.planets) drawPlanet(ctx, camera, planet, nowSeconds);
  for (const site of game.world.anomalies) drawAnomaly(ctx, camera, site, nowSeconds);
  if (game.world.signal.revealed) drawAnomaly(ctx, camera, game.world.signal, nowSeconds);
  drawScanPulse(ctx, camera, game.scanner, game.ship);
  drawNavMarker(ctx, camera, game.ship);
  drawSurveyRing(ctx, camera, game.surveyTarget);
  drawShip(ctx, camera, game.ship, nowSeconds);
  return camera;
}
