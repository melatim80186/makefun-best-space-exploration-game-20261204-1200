// STARWARD SURVEY — ship physics and input.
// One job: the survey skiff itself — thrust, drift, braking, mouse
// navigation, and the trail it leaves behind. No drawing here.

function createShip() {
  return {
    x: SHIP_TUNING.startX,
    y: SHIP_TUNING.startY,
    angle: SHIP_TUNING.startAngle,
    vx: 0,
    vy: 0,
    thrusting: false,
    braking: false,
    flame: 0,
    trail: [],
    navTarget: null,
    hull: HULL_TUNING.max,
    invulnerableUntil: 0,
  };
}

function createInputState() {
  return {
    left: false,
    right: false,
    thrust: false,
    brake: false,
    scanQueued: false,
    pauseQueued: false,
    startQueued: false,
  };
}

function angleDifference(from, to) {
  let diff = to - from;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function steerShipToward(ship, targetX, targetY, dt) {
  // Mouse navigation: turn toward the clicked point, thrust when lined up.
  const wanted = Math.atan2(targetY - ship.y, targetX - ship.x);
  const diff = angleDifference(ship.angle, wanted);
  const turn = Math.max(-SHIP_TUNING.turnRate * dt, Math.min(SHIP_TUNING.turnRate * dt, diff));
  ship.angle += turn;
  const distance = Math.hypot(targetX - ship.x, targetY - ship.y);
  if (distance < 26) {
    ship.navTarget = null;
    return false;
  }
  if (Math.abs(diff) < 0.5) {
    ship.vx += Math.cos(ship.angle) * SHIP_TUNING.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP_TUNING.thrustAccel * dt;
    ship.thrusting = true;
    return true;
  }
  return false;
}

function updateShip(ship, input, dt, nowSeconds) {
  ship.thrusting = false;
  ship.braking = false;

  if (input.left) ship.angle -= SHIP_TUNING.turnRate * dt;
  if (input.right) ship.angle += SHIP_TUNING.turnRate * dt;

  let burned = false;
  if (ship.navTarget) {
    burned = steerShipToward(ship, ship.navTarget.x, ship.navTarget.y, dt);
  }
  if (input.thrust) {
    ship.vx += Math.cos(ship.angle) * SHIP_TUNING.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP_TUNING.thrustAccel * dt;
    ship.thrusting = true;
    burned = true;
  }
  if (input.brake) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 4) {
      const cut = Math.min(speed, SHIP_TUNING.brakeDecel * dt);
      ship.vx -= (ship.vx / speed) * cut;
      ship.vy -= (ship.vy / speed) * cut;
    }
    ship.braking = true;
    burned = true;
  }

  // Drift: velocity decays slowly, so the ship keeps gliding.
  const drag = Math.max(0, 1 - SHIP_TUNING.dragPerSecond * dt);
  ship.vx *= drag;
  ship.vy *= drag;

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_TUNING.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP_TUNING.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP_TUNING.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The Reach has an edge: bounce softly off the map border.
  const m = 30;
  if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.width - m) { ship.x = WORLD.width - m; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < m) { ship.y = m; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.height - m) { ship.y = WORLD.height - m; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Engine flame swells with thrust and fades without it.
  const targetFlame = ship.thrusting ? 1 : 0;
  ship.flame += (targetFlame - ship.flame) * Math.min(1, dt * 8);

  ship.trail.push({ x: ship.x, y: ship.y });
  while (ship.trail.length > SHIP_TUNING.trailLength) ship.trail.shift();

  return { burnedFuel: burned };
}

function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

function bounceShipOffAsteroid(ship, rock) {
  // Shove the ship away from the rock and cost it some hull.
  const dx = ship.x - rock.x;
  const dy = ship.y - rock.y;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const push = HULL_TUNING.asteroidBounce;
  ship.vx += (dx / dist) * push;
  ship.vy += (dy / dist) * push;
  ship.x = rock.x + (dx / dist) * (rock.radius + SHIP_TUNING.radius + 2);
  ship.y = rock.y + (dy / dist) * (rock.radius + SHIP_TUNING.radius + 2);
  ship.hull = Math.max(0, ship.hull - HULL_TUNING.asteroidHitDamage);
}
