import { Link } from 'react-router-dom'

const GAMES = [
  {
    title: 'Physics Sandbox',
    blurb:
      'Slingshot balls into a canvas, grab them mid-flight, switch gravity off and watch them drift, or blow the whole thing apart.',
    tags: ['Collisions', 'Magnets', 'Touch'],
    to: '/projects/physics',
  },
  {
    title: 'Maze Runner',
    blurb:
      'Race through a freshly generated maze. Three sizes, a torch mode that hides everything but your immediate surroundings, and your best time saved.',
    tags: ['3 levels', 'Torch mode', 'Best times'],
    to: '/projects/maze',
  },
]

function Games() {
  return (
    <main className="page">
      <h2>Games</h2>
      <p className="muted">Small things built to be played with, not just looked at.</p>
      <ul className="grid">
        {GAMES.map((game) => (
          <li className="card" key={game.title}>
            <h3>{game.title}</h3>
            <p>{game.blurb}</p>
            <ul className="tags">
              {game.tags.map((tag) => (
                <li className="tag" key={tag}>{tag}</li>
              ))}
            </ul>
            <Link className="btn" to={game.to}>Play</Link>
          </li>
        ))}
      </ul>
    </main>
  )
}

export default Games
