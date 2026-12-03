const BG = '#242424'
const WALL = 'rgba(255, 255, 255, 0.8)'
const PLAYER = '#646cff'
const GOAL = '#35d7a1'

export function drawScene(ctx, state) {
  const { grid, cell, player, goal } = state
  const cols = grid[0].length
  const rows = grid.length

  ctx.fillStyle = BG
  ctx.fillRect(0, 0, cols * cell, rows * cell)

  drawGoal(ctx, goal, cell)
  drawWalls(ctx, grid, cell)
  drawPlayer(ctx, player, cell)
}

function drawGoal(ctx, goal, cell) {
  const inset = Math.round(cell * 0.28)
  ctx.fillStyle = GOAL
  ctx.fillRect(goal.x * cell + inset, goal.y * cell + inset, cell - inset * 2, cell - inset * 2)
}

function drawWalls(ctx, grid, cell) {
  const cols = grid[0].length
  const rows = grid.length
  ctx.strokeStyle = WALL
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const px = x * cell
      const py = y * cell
      const walls = grid[y][x].walls
      if (walls[0]) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py) }
      if (walls[3]) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell) }
      if (x === cols - 1 && walls[1]) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell) }
      if (y === rows - 1 && walls[2]) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell) }
    }
  }
  ctx.stroke()
}

function drawPlayer(ctx, player, cell) {
  const inset = Math.round(cell * 0.22)
  ctx.fillStyle = PLAYER
  ctx.fillRect(
    player.rx * cell + inset,
    player.ry * cell + inset,
    cell - inset * 2,
    cell - inset * 2
  )
}
