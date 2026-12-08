// Pure collision helpers: circle against a wall segment, and the moving flipper.
// Nothing here knows about score or missions; table.js decides what a hit means.

/** Closest point on segment (x1,y1)-(x2,y2) to point (px,py), plus its segment fraction. */
export function closestOnSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 0) t = Math.min(1, Math.max(0, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return { x: x1 + dx * t, y: y1 + dy * t, t };
}

/**
 * Push a ball out of a wall segment and bounce it. Returns the hit normal, or null.
 * `radius` is the wall's own thickness (0 for a thin wall, the flipper's radius for one).
 */
export function collideSegment(ball, x1, y1, x2, y2, radius, restitution) {
  const closest = closestOnSegment(ball.x, ball.y, x1, y1, x2, y2);
  let nx = ball.x - closest.x;
  let ny = ball.y - closest.y;
  const minDist = ball.r + radius;
  const distSq = nx * nx + ny * ny;
  if (distSq >= minDist * minDist) return null;
  let dist = Math.sqrt(distSq);
  if (dist < 0.0001) {
    // Dead centre on the segment: push straight up, the only sane way out.
    nx = 0;
    ny = -1;
    dist = 0.0001;
  } else {
    nx /= dist;
    ny /= dist;
  }
  ball.x = closest.x + nx * minDist;
  ball.y = closest.y + ny * minDist;
  const into = ball.vx * nx + ball.vy * ny;
  if (into < 0) {
    ball.vx -= (1 + restitution) * into * nx;
    ball.vy -= (1 + restitution) * into * ny;
  }
  return { nx, ny, x: closest.x, y: closest.y };
}

/** Push a ball out of a solid circle (bumper, target) and bounce it. Returns the normal, or null. */
export function collideCircle(ball, cx, cy, radius, restitution) {
  let nx = ball.x - cx;
  let ny = ball.y - cy;
  const minDist = ball.r + radius;
  const distSq = nx * nx + ny * ny;
  if (distSq >= minDist * minDist) return null;
  let dist = Math.sqrt(distSq);
  if (dist < 0.0001) {
    nx = 0;
    ny = 1;
    dist = 0.0001;
  } else {
    nx /= dist;
    ny /= dist;
  }
  ball.x = cx + nx * minDist;
  ball.y = cy + ny * minDist;
  const into = ball.vx * nx + ball.vy * ny;
  if (into < 0) {
    ball.vx -= (1 + restitution) * into * nx;
    ball.vy -= (1 + restitution) * into * ny;
  }
  return { nx, ny };
}

/**
 * A flipper is a segment from its pivot to its tip, swinging with angular velocity omega.
 * Collide the ball with it, letting the swing throw the ball: the contact point's own
 * velocity joins the bounce, and a fast upward swing adds a snap kick along the normal.
 */
export function collideFlipper(ball, pivot, angle, length, radius, omega, snapKick) {
  const tipX = pivot.x + Math.cos(angle) * length;
  const tipY = pivot.y + Math.sin(angle) * length;
  const closest = closestOnSegment(ball.x, ball.y, pivot.x, pivot.y, tipX, tipY);
  let nx = ball.x - closest.x;
  let ny = ball.y - closest.y;
  const minDist = ball.r + radius;
  const distSq = nx * nx + ny * ny;
  if (distSq >= minDist * minDist) return null;
  let dist = Math.sqrt(distSq);
  if (dist < 0.0001) {
    nx = 0;
    ny = -1;
    dist = 0.0001;
  } else {
    nx /= dist;
    ny /= dist;
  }
  ball.x = closest.x + nx * minDist;
  ball.y = closest.y + ny * minDist;
  // Velocity of the contact point itself: omega cross (point - pivot).
  const rx = closest.x - pivot.x;
  const ry = closest.y - pivot.y;
  const px = -omega * ry;
  const py = omega * rx;
  const relVx = ball.vx - px;
  const relVy = ball.vy - py;
  const into = relVx * nx + relVy * ny;
  if (into < 0) {
    const restitution = 0.25;
    ball.vx -= (1 + restitution) * into * nx;
    ball.vy -= (1 + restitution) * into * ny;
    // A flipper snapping up throws the ball, hardest near the tip.
    if (omega !== 0) {
      const reach = closest.t;
      const kick = snapKick * reach * Math.min(1, Math.abs(omega) / 12);
      const sign = omega > 0 ? 1 : -1;
      ball.vx += sign * kick * nx * 0.35;
      ball.vy -= Math.abs(kick) * 0.9;
    }
  }
  return { nx, ny, x: closest.x, y: closest.y, t: closest.t };
}

/** Two equal balls, elastic with a little loss. */
export function collideBalls(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minDist = a.r + b.r;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist || distSq < 0.0001) return;
  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = (minDist - dist) / 2;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;
  const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (rel < 0) {
    const impulse = -rel * 0.8;
    a.vx -= impulse * nx;
    a.vy -= impulse * ny;
    b.vx += impulse * nx;
    b.vy += impulse * ny;
  }
}

/** Clamp a ball's speed so a long fall never tunnels through a wall. */
export function clampSpeed(ball, maxSpeed) {
  const speedSq = ball.vx * ball.vx + ball.vy * ball.vy;
  if (speedSq > maxSpeed * maxSpeed) {
    const scale = maxSpeed / Math.sqrt(speedSq);
    ball.vx *= scale;
    ball.vy *= scale;
  }
}
