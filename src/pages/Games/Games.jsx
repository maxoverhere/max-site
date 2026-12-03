import { Link } from 'react-router-dom'

const GAMES = [
  {
    title: 'Physics Sandbox',
    blurb:
      'Slingshot balls into a canvas, grab them mid-flight, drag them around with a magnet, or switch gravity off and watch them drift.',
    tags: ['Collisions', 'Magnets', 'Touch'],
    to: '/projects/physics',
    action: 'Play',
  },
  {
    title: 'Maze Runner',
    blurb:
      'Race through a freshly generated maze. Three sizes, a timer counting against you, and your best time kept for each one.',
    tags: ['3 sizes', 'Best times', 'Touch'],
    to: '/projects/maze',
    action: 'Play',
  },
  {
    title: 'Chess AI',
    blurb:
      'A chess game I wrote in VB.NET. Two players on one machine, or take on the AI at easy or hard. Windows only — unzip it and run the exe.',
    tags: ['Windows', 'vs AI', '2 player'],
    href: '/chess-ai.zip',
    action: 'Download (4.3 MB)',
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
            {game.href ? (
              <a className="btn" href={game.href} download>{game.action}</a>
            ) : (
              <Link className="btn" to={game.to}>{game.action}</Link>
            )}
          </li>
        ))}
      </ul>
    </main>
  )
}

export default Games
