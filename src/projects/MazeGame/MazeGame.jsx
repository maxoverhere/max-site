import { useCallback, useEffect, useRef, useState } from 'react'
import { generateMaze, canMove, formatTime, DIRS } from './mazeLogic'
import { drawScene } from './mazeRender'
import './maze.css'

const LEVELS = {
  easy: { label: 'Easy', cols: 15, rows: 9, braid: 0.12 },
  medium: { label: 'Medium', cols: 23, rows: 15, braid: 0.18 },
  hard: { label: 'Hard', cols: 33, rows: 21, braid: 0.25 },
}

const KEY_TO_DIR = {
  ArrowUp: 0, w: 0, W: 0,
  ArrowRight: 1, d: 1, D: 1,
  ArrowDown: 2, s: 2, S: 2,
  ArrowLeft: 3, a: 3, A: 3,
}

const BEST_KEY = 'maze-best-scores'

function loadBests() {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY)) || {}
  } catch {
    return {}
  }
}

function saveBests(bests) {
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(bests))
  } catch { /* storage unavailable — scores just won't persist */ }
}

function MazeGame() {
  const canvasRef = useRef(null)
  const wrapRef = useRef(null)

  const [level, setLevel] = useState('medium')
  const [seed, setSeed] = useState(0)
  const [status, setStatus] = useState('ready')
  const [moves, setMoves] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [bests, setBests] = useState(loadBests)
  const [isBest, setIsBest] = useState(false)

  const gridRef = useRef(null)
  const playerRef = useRef({ x: 0, y: 0, rx: 0, ry: 0 })
  const cellRef = useRef(28)
  const startedAtRef = useRef(0)
  const statusRef = useRef('ready')
  const movesRef = useRef(0)
  const bestsRef = useRef(bests)

  const config = LEVELS[level]
  const goal = { x: config.cols - 1, y: config.rows - 1 }

  statusRef.current = status
  bestsRef.current = bests

  // Build a fresh maze whenever the level or the "new maze" seed changes.
  useEffect(() => {
    gridRef.current = generateMaze(config.cols, config.rows, { braid: config.braid })
    playerRef.current = { x: 0, y: 0, rx: 0, ry: 0 }
    movesRef.current = 0
    startedAtRef.current = 0
    setMoves(0)
    setElapsed(0)
    setIsBest(false)
    setStatus('ready')
  }, [level, seed, config.cols, config.rows, config.braid])

  // Keep the canvas sized to its container so the maze always fits on screen.
  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return

    const resize = () => {
      const available = wrap.clientWidth || 800
      const cell = Math.max(14, Math.min(40, Math.floor(available / config.cols)))
      cellRef.current = cell
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = config.cols * cell * dpr
      canvas.height = config.rows * cell * dpr
      canvas.style.width = `${config.cols * cell}px`
      canvas.style.height = `${config.rows * cell}px`
      const ctx = canvas.getContext('2d')
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [config.cols, config.rows])

  // Single render loop for the lifetime of the component.
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let raf = 0
    let last = performance.now()

    const frame = (time) => {
      const dt = Math.min(0.05, (time - last) / 1000)
      last = time
      const grid = gridRef.current
      if (grid) {
        const player = playerRef.current
        // Ease the drawn position toward the grid position for smooth motion.
        const ease = 1 - Math.pow(0.0015, dt)
        player.rx += (player.x - player.rx) * ease
        player.ry += (player.y - player.ry) * ease

        drawScene(ctx, {
          grid,
          cell: cellRef.current,
          player,
          goal: { x: grid[0].length - 1, y: grid.length - 1 },
        })
      }
      raf = requestAnimationFrame(frame)
    }

    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  // Tick the on-screen clock while a run is in progress.
  useEffect(() => {
    if (status !== 'playing') return
    const id = setInterval(() => setElapsed(performance.now() - startedAtRef.current), 80)
    return () => clearInterval(id)
  }, [status])

  const finish = useCallback((finalMoves) => {
    const totalMs = performance.now() - startedAtRef.current
    setElapsed(totalMs)
    setStatus('won')
    // Mark the ref immediately so no further move lands before React re-renders.
    statusRef.current = 'won'

    const current = bestsRef.current[level]
    const beat = !current || totalMs < current.time
    setIsBest(beat)
    if (beat) {
      const next = { ...bestsRef.current, [level]: { time: totalMs, moves: finalMoves } }
      bestsRef.current = next
      setBests(next)
      saveBests(next)
    }
  }, [level])

  const move = useCallback((dirIndex) => {
    if (statusRef.current === 'won') return
    const grid = gridRef.current
    const player = playerRef.current
    if (!grid || !canMove(grid, player.x, player.y, dirIndex)) return

    if (statusRef.current === 'ready') {
      startedAtRef.current = performance.now()
      setStatus('playing')
      statusRef.current = 'playing'
    }

    player.x += DIRS[dirIndex].dx
    player.y += DIRS[dirIndex].dy
    movesRef.current += 1
    setMoves(movesRef.current)

    if (player.x === grid[0].length - 1 && player.y === grid.length - 1) {
      finish(movesRef.current)
    }
  }, [finish])

  useEffect(() => {
    const onKey = (e) => {
      const dir = KEY_TO_DIR[e.key]
      if (dir === undefined) return
      e.preventDefault()
      move(dir)
    }
    window.addEventListener('keydown', onKey, { passive: false })
    return () => window.removeEventListener('keydown', onKey)
  }, [move])

  // Swipe support on the canvas for touch devices.
  const swipeRef = useRef(null)
  const onPointerDown = (e) => {
    swipeRef.current = { x: e.clientX, y: e.clientY }
  }
  const onPointerUp = (e) => {
    const start = swipeRef.current
    swipeRef.current = null
    if (!start) return
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : 3)
    else move(dy > 0 ? 2 : 0)
  }

  const best = bests[level]

  return (
    <main className="page maze">
      <header className="maze__head">
        <div>
          <h2>Maze Runner</h2>
        </div>
        <dl className="maze__stats">
          <div className="maze__stat">
            <dt>Time</dt>
            <dd>{formatTime(elapsed)}</dd>
          </div>
          <div className="maze__stat">
            <dt>Moves</dt>
            <dd>{moves}</dd>
          </div>
          <div className="maze__stat">
            <dt>Best</dt>
            <dd>{best ? formatTime(best.time) : '—'}</dd>
          </div>
        </dl>
      </header>

      <div className="maze__controls">
        <div className="maze__segmented" role="group" aria-label="Difficulty">
          {Object.entries(LEVELS).map(([key, value]) => (
            <button
              key={key}
              type="button"
              className={`maze__seg ${level === key ? 'is-active' : ''}`}
              onClick={() => setLevel(key)}
            >
              {value.label}
            </button>
          ))}
        </div>
        <button type="button" className="btn maze__btn" onClick={() => setSeed((s) => s + 1)}>
          New maze
        </button>
      </div>

      <div className="maze__stage" ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="maze-canvas"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
        />
        {status === 'won' && (
          <div className="maze__overlay">
            <div className="maze__card">
              <h3>{isBest ? 'New best time!' : 'Solved'}</h3>
              <p>{formatTime(elapsed)} · {moves} moves</p>
              <button type="button" className="btn" onClick={() => setSeed((s) => s + 1)}>
                Play again
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="maze__pad" aria-hidden="false">
        <button type="button" className="maze__key maze__key--up" onClick={() => move(0)} aria-label="Move up">↑</button>
        <button type="button" className="maze__key maze__key--left" onClick={() => move(3)} aria-label="Move left">←</button>
        <button type="button" className="maze__key maze__key--down" onClick={() => move(2)} aria-label="Move down">↓</button>
        <button type="button" className="maze__key maze__key--right" onClick={() => move(1)} aria-label="Move right">→</button>
      </div>
    </main>
  )
}

export default MazeGame
