export const GRAVITY = 1400
const RESTITUTION = 0.68
const DRAG = 0.06

// A small flat palette, so the balls read as a set rather than a rainbow.
export const COLORS = ['#646cff', '#35d7a1', '#ff6b6b', '#ffd666', '#e8e8e8', '#c678dd']

export const MAX_BALLS = 160

let nextId = 1

export function createBall(x, y, { r = 14, vx = 0, vy = 0, color } = {}) {
  return {
    id: nextId++,
    x,
    y,
    vx,
    vy,
    r,
    mass: r * r,
    color: color ?? COLORS[(Math.random() * COLORS.length) | 0],
  }
}

export function createWorld(width, height) {
  return {
    width,
    height,
    balls: [],
    particles: [],
    settings: {
      gravity: GRAVITY,
      restitution: RESTITUTION,
      drag: DRAG,
      collisions: true,
      paused: false,
    },
    pointer: { x: 0, y: 0, active: false, mode: 'none' },
    held: null,
  }
}

/** Advances the simulation. Split into substeps so fast balls don't tunnel. */
export function stepWorld(world, dt) {
  const substeps = 3
  const h = dt / substeps
  for (let s = 0; s < substeps; s++) {
    integrate(world, h)
    if (world.settings.collisions) resolveCollisions(world)
    resolveWalls(world, h)
  }
  stepParticles(world, dt)
}

function integrate(world, dt) {
  const { gravity, drag } = world.settings
  const pointer = world.pointer
  const pull = pointer.active && (pointer.mode === 'attract' || pointer.mode === 'repel')
  const sign = pointer.mode === 'repel' ? -1 : 1

  for (const b of world.balls) {
    if (world.held && world.held.id === b.id) continue

    b.vy += gravity * dt

    if (pull) {
      // 1/distance falloff with a ceiling: reaches across the canvas without
      // becoming violent when a ball sits right under the cursor.
      const dx = pointer.x - b.x
      const dy = pointer.y - b.y
      const dist = Math.sqrt(dx * dx + dy * dy) + 1
      const force = sign * Math.min(2200, 380_000 / dist)
      b.vx += (dx / dist) * force * dt
      b.vy += (dy / dist) * force * dt
    }

    if (drag > 0) {
      const damp = Math.exp(-drag * 4 * dt)
      b.vx *= damp
      b.vy *= damp
    }

    b.x += b.vx * dt
    b.y += b.vy * dt
  }
}

function resolveWalls(world, dt) {
  const { width, height } = world
  const e = world.settings.restitution

  for (const b of world.balls) {
    if (world.held && world.held.id === b.id) continue

    if (b.x - b.r < 0) {
      b.x = b.r
      if (b.vx < 0) { b.vx = -b.vx * e; impact(world, b, b.x, b.y, Math.abs(b.vx)) }
    } else if (b.x + b.r > width) {
      b.x = width - b.r
      if (b.vx > 0) { b.vx = -b.vx * e; impact(world, b, b.x, b.y, Math.abs(b.vx)) }
    }

    if (b.y - b.r < 0) {
      b.y = b.r
      if (b.vy < 0) { b.vy = -b.vy * e; impact(world, b, b.x, b.y, Math.abs(b.vy)) }
    } else if (b.y + b.r > height) {
      b.y = height - b.r
      if (b.vy > 0) {
        b.vy = -b.vy * e
        impact(world, b, b.x, b.y + b.r, Math.abs(b.vy))
      }
      // Rolling friction along the floor so piles eventually settle.
      b.vx *= Math.exp(-1.2 * dt)
      if (Math.abs(b.vy) < 12) b.vy = 0
    }
  }
}

function resolveCollisions(world) {
  const balls = world.balls
  const e = world.settings.restitution

  for (let i = 0; i < balls.length; i++) {
    const a = balls[i]
    for (let j = i + 1; j < balls.length; j++) {
      const b = balls[j]
      const dx = b.x - a.x
      const dy = b.y - a.y
      const minDist = a.r + b.r
      const distSq = dx * dx + dy * dy
      if (distSq >= minDist * minDist || distSq === 0) continue

      const dist = Math.sqrt(distSq)
      const nx = dx / dist
      const ny = dy / dist
      const overlap = minDist - dist
      const totalMass = a.mass + b.mass
      const aHeld = world.held && world.held.id === a.id
      const bHeld = world.held && world.held.id === b.id

      // Push apart proportionally to mass (a held ball acts immovable).
      if (aHeld && !bHeld) {
        b.x += nx * overlap
        b.y += ny * overlap
      } else if (bHeld && !aHeld) {
        a.x -= nx * overlap
        a.y -= ny * overlap
      } else if (!aHeld && !bHeld) {
        a.x -= nx * overlap * (b.mass / totalMass)
        a.y -= ny * overlap * (b.mass / totalMass)
        b.x += nx * overlap * (a.mass / totalMass)
        b.y += ny * overlap * (a.mass / totalMass)
      }

      const rvx = b.vx - a.vx
      const rvy = b.vy - a.vy
      const sepSpeed = rvx * nx + rvy * ny
      if (sepSpeed > 0) continue

      const impulse = (-(1 + e) * sepSpeed) / (1 / a.mass + 1 / b.mass)
      if (!aHeld) {
        a.vx -= (impulse * nx) / a.mass
        a.vy -= (impulse * ny) / a.mass
      }
      if (!bHeld) {
        b.vx += (impulse * nx) / b.mass
        b.vy += (impulse * ny) / b.mass
      }

      const strength = Math.abs(sepSpeed)
      if (strength > 150) {
        spawnSparks(world, a.x + nx * a.r, a.y + ny * a.r, strength, a.color)
      }
    }
  }
}

function impact(world, ball, x, y, speed) {
  if (speed < 220) return
  spawnSparks(world, x, y, speed, ball.color)
}

function spawnSparks(world, x, y, speed, color) {
  if (world.particles.length > 420) return
  const count = Math.min(6, 2 + ((speed / 320) | 0))
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2
    const sp = 40 + Math.random() * Math.min(420, speed * 0.5)
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * sp,
      vy: Math.sin(angle) * sp,
      life: 1,
      size: 2,
      color,
    })
  }
}

function stepParticles(world, dt) {
  const parts = world.particles
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]
    p.vy += 600 * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.life -= dt * 2.2
    if (p.life <= 0) parts.splice(i, 1)
  }
}

export function findBallAt(world, x, y) {
  for (let i = world.balls.length - 1; i >= 0; i--) {
    const b = world.balls[i]
    const dx = b.x - x
    const dy = b.y - y
    if (dx * dx + dy * dy <= b.r * b.r + 64) return b
  }
  return null
}

export function addBall(world, ball) {
  world.balls.push(ball)
  if (world.balls.length > MAX_BALLS) world.balls.shift()
  return ball
}
