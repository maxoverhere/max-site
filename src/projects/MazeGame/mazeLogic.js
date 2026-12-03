// Direction table: index matches the wall index stored on each cell.
// 0 = up, 1 = right, 2 = down, 3 = left
export const DIRS = [
  { name: 'up', dx: 0, dy: -1, wall: 0, opposite: 2 },
  { name: 'right', dx: 1, dy: 0, wall: 1, opposite: 3 },
  { name: 'down', dx: 0, dy: 1, wall: 2, opposite: 0 },
  { name: 'left', dx: -1, dy: 0, wall: 3, opposite: 1 },
]

function makeGrid(cols, rows) {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ visited: false, walls: [true, true, true, true] }))
  )
}

/**
 * Recursive-backtracker maze, optionally "braided" so a share of dead ends are
 * opened up. Braiding creates loops, which makes the maze far more interesting
 * to play: wall-following no longer trivially solves it.
 */
export function generateMaze(cols, rows, { braid = 0 } = {}) {
  const grid = makeGrid(cols, rows)

  const inBounds = (x, y) => x >= 0 && x < cols && y >= 0 && y < rows
  const neighbours = (x, y) =>
    DIRS.map((d) => ({ x: x + d.dx, y: y + d.dy, dir: d })).filter((n) => inBounds(n.x, n.y))

  const stack = [[0, 0]]
  grid[0][0].visited = true

  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1]
    const options = neighbours(cx, cy).filter((n) => !grid[n.y][n.x].visited)
    if (!options.length) {
      stack.pop()
      continue
    }
    const pick = options[(Math.random() * options.length) | 0]
    grid[cy][cx].walls[pick.dir.wall] = false
    grid[pick.y][pick.x].walls[pick.dir.opposite] = false
    grid[pick.y][pick.x].visited = true
    stack.push([pick.x, pick.y])
  }

  if (braid > 0) {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const walls = grid[y][x].walls
        const open = walls.filter((w) => !w).length
        if (open > 1 || Math.random() > braid) continue
        const closed = neighbours(x, y).filter((n) => grid[y][x].walls[n.dir.wall])
        if (!closed.length) continue
        const pick = closed[(Math.random() * closed.length) | 0]
        grid[y][x].walls[pick.dir.wall] = false
        grid[pick.y][pick.x].walls[pick.dir.opposite] = false
      }
    }
  }

  return grid
}

export function canMove(grid, x, y, dirIndex) {
  const cell = grid[y]?.[x]
  if (!cell || cell.walls[dirIndex]) return false
  const d = DIRS[dirIndex]
  const nx = x + d.dx
  const ny = y + d.dy
  return Boolean(grid[ny]?.[nx])
}

export function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 100) / 10)
  const mins = Math.floor(total / 60)
  const secs = (total - mins * 60).toFixed(1)
  return mins > 0 ? `${mins}:${secs.padStart(4, '0')}` : `${secs}s`
}
