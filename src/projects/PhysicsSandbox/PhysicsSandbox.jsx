import { useCallback, useEffect, useRef, useState } from 'react'
import {
  GRAVITY,
  COLORS,
  createWorld,
  createBall,
  addBall,
  stepWorld,
  findBallAt,
} from './physicsLogic'
import { drawWorld } from './physicsRender'
import './physics.css'

const BASE_W = 900
const BASE_H = 520
const MIN_R = 7
const MAX_R = 46

function PhysicsSandbox() {
  const canvasRef = useRef(null)
  const wrapRef = useRef(null)
  const worldRef = useRef(null)
  const aimRef = useRef(null)
  const dragRef = useRef(null)

  const [gravityOn, setGravityOn] = useState(true)
  const [collisions, setCollisions] = useState(true)
  const [paused, setPaused] = useState(false)
  const [pointerMode, setPointerMode] = useState('none')

  if (!worldRef.current) worldRef.current = createWorld(BASE_W, BASE_H)

  // Mirror control state into the world object the loop reads each frame.
  useEffect(() => {
    const s = worldRef.current.settings
    s.gravity = gravityOn ? GRAVITY : 0
    s.collisions = collisions
    s.paused = paused
    worldRef.current.pointer.mode = pointerMode
  }, [gravityOn, collisions, paused, pointerMode])

  const seed = useCallback((n = 14) => {
    const world = worldRef.current
    for (let i = 0; i < n; i++) {
      addBall(
        world,
        createBall(
          40 + Math.random() * (world.width - 80),
          40 + Math.random() * (world.height * 0.5),
          {
            r: 9 + Math.random() * 16,
            vx: (Math.random() * 2 - 1) * 260,
            vy: (Math.random() * 2 - 1) * 120,
          }
        )
      )
    }
  }, [])

  // Seed once. Guarded so StrictMode's double-invoke doesn't double the balls.
  useEffect(() => {
    if (worldRef.current.balls.length === 0) seed(16)
  }, [seed])

  // Keep the canvas crisp and scaled to its container.
  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return

    const resize = () => {
      const cssWidth = Math.min(BASE_W, wrap.clientWidth || BASE_W)
      // Narrow screens get a taller, portrait-ish arena so there's room to play.
      const portrait = cssWidth < 560
      const cssHeight = Math.round(
        portrait ? Math.min(cssWidth * 1.3, 560) : cssWidth * (BASE_H / BASE_W)
      )
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(cssWidth * dpr)
      canvas.height = Math.round(cssHeight * dpr)
      canvas.style.width = `${cssWidth}px`
      canvas.style.height = `${cssHeight}px`
      // World units are CSS pixels, so the transform only handles DPR.
      canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0)

      const world = worldRef.current
      world.width = cssWidth
      world.height = cssHeight
      // Keep everything inside the new bounds.
      for (const b of world.balls) {
        b.x = Math.min(Math.max(b.r, b.x), cssWidth - b.r)
        b.y = Math.min(Math.max(b.r, b.y), cssHeight - b.r)
      }
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [])

  // The simulation + render loop, started once.
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const world = worldRef.current
    let raf = 0
    let last = performance.now()

    const frame = (time) => {
      const dt = Math.min(1 / 30, (time - last) / 1000)
      last = time
      if (!world.settings.paused) stepWorld(world, dt)
      drawWorld(ctx, world, aimRef.current)
      raf = requestAnimationFrame(frame)
    }

    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  const toWorld = (e) => {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    // clientLeft/Top discount the canvas border so world units line up exactly.
    return {
      x: e.clientX - rect.left - canvas.clientLeft,
      y: e.clientY - rect.top - canvas.clientTop,
    }
  }

  const onPointerDown = (e) => {
    // Capture keeps the drag alive outside the canvas, but it can throw for a
    // pointer the browser no longer tracks — never let that kill the gesture.
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId)
    } catch { /* capture is a nicety, not a requirement */ }
    const world = worldRef.current
    const pos = toWorld(e)
    world.pointer.x = pos.x
    world.pointer.y = pos.y
    world.pointer.active = true

    if (pointerMode !== 'none') return

    const hit = findBallAt(world, pos.x, pos.y)
    if (hit) {
      // Grab an existing ball and fling it on release.
      world.held = hit
      dragRef.current = { ball: hit, history: [{ ...pos, t: performance.now() }] }
      return
    }

    // Empty space: charge up a new ball, aim by dragging, fire on release.
    aimRef.current = {
      x: pos.x,
      y: pos.y,
      toX: pos.x,
      toY: pos.y,
      r: MIN_R,
      color: COLORS[(Math.random() * COLORS.length) | 0],
      start: performance.now(),
    }
  }

  const onPointerMove = (e) => {
    const world = worldRef.current
    const pos = toWorld(e)
    world.pointer.x = pos.x
    world.pointer.y = pos.y

    const dragging = dragRef.current
    if (dragging) {
      dragging.ball.x = pos.x
      dragging.ball.y = pos.y
      dragging.history.push({ ...pos, t: performance.now() })
      if (dragging.history.length > 6) dragging.history.shift()
      return
    }

    const aim = aimRef.current
    if (aim) {
      aim.toX = pos.x
      aim.toY = pos.y
      const held = (performance.now() - aim.start) / 1000
      aim.r = Math.min(MAX_R, MIN_R + held * 26)
    }
  }

  const onPointerUp = (e) => {
    const world = worldRef.current
    const pos = toWorld(e)
    world.pointer.active = false

    const dragging = dragRef.current
    if (dragging) {
      const history = dragging.history
      const first = history[0]
      const lastPoint = history[history.length - 1]
      const span = Math.max(16, lastPoint.t - first.t)
      dragging.ball.vx = ((lastPoint.x - first.x) / span) * 1000
      dragging.ball.vy = ((lastPoint.y - first.y) / span) * 1000
      world.held = null
      dragRef.current = null
      return
    }

    const aim = aimRef.current
    if (aim) {
      aimRef.current = null
      const dx = pos.x - aim.x
      const dy = pos.y - aim.y
      addBall(
        world,
        createBall(aim.x, aim.y, {
          r: aim.r,
          vx: dx * 3.2,
          vy: dy * 3.2,
          color: aim.color,
        })
      )
    }
  }

  const clear = () => {
    worldRef.current.balls.length = 0
    worldRef.current.particles.length = 0
    worldRef.current.held = null
  }

  return (
    <main className="page physics">
      <h2>Physics Sandbox</h2>

      <div className="physics__stage" ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="physics-canvas"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />
      </div>

      <section className="physics__panel">
        <div className="physics__group">
          <span className="physics__label">Pointer</span>
          <div className="physics__row">
            {[
              ['none', 'Launch'],
              ['attract', 'Attract'],
              ['repel', 'Repel'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`physics__chip ${pointerMode === key ? 'is-active' : ''}`}
                onClick={() => setPointerMode(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="physics__group">
          <span className="physics__label">Actions</span>
          <div className="physics__row">
            <button type="button" className="physics__chip" onClick={() => seed(12)}>+12 balls</button>
            <button type="button" className="physics__chip" onClick={clear}>Clear</button>
            <button
              type="button"
              className={`physics__chip ${paused ? 'is-active' : ''}`}
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              className={`physics__chip ${gravityOn ? 'is-active' : ''}`}
              onClick={() => setGravityOn((g) => !g)}
              aria-pressed={gravityOn}
            >
              Gravity
            </button>
            <button
              type="button"
              className={`physics__chip ${collisions ? 'is-active' : ''}`}
              onClick={() => setCollisions((c) => !c)}
            >
              Collisions
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}

export default PhysicsSandbox
