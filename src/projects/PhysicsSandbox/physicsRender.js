const BG = '#242424'

export function drawWorld(ctx, world, aim) {
  const { width, height, balls, particles, pointer } = world

  ctx.fillStyle = BG
  ctx.fillRect(0, 0, width, height)

  if (pointer.active && pointer.mode !== 'none' && !aim) drawField(ctx, pointer)
  for (const b of balls) drawBall(ctx, b)
  drawParticles(ctx, particles)
  if (aim) drawAim(ctx, aim)
}

function drawField(ctx, pointer) {
  ctx.strokeStyle = pointer.mode === 'repel' ? '#ff6b6b' : '#646cff'
  ctx.lineWidth = 1
  ctx.setLineDash([4, 4])
  ctx.beginPath()
  ctx.arc(pointer.x, pointer.y, 120, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])
}

function drawBall(ctx, b) {
  ctx.fillStyle = b.color
  ctx.beginPath()
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2)
  ctx.fill()
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life)
    ctx.fillStyle = p.color
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size)
  }
  ctx.globalAlpha = 1
}

function drawAim(ctx, aim) {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)'
  ctx.lineWidth = 1
  ctx.setLineDash([4, 4])
  ctx.beginPath()
  ctx.moveTo(aim.x, aim.y)
  ctx.lineTo(aim.toX, aim.toY)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.strokeStyle = aim.color
  ctx.beginPath()
  ctx.arc(aim.x, aim.y, aim.r, 0, Math.PI * 2)
  ctx.stroke()
}
