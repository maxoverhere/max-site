import { Link } from 'react-router-dom'

const GAMES = [
  {
    title: 'Physics Sandbox',
    blurb: 'Canvas-based physics playground.',
    to: '/projects/physics',
  },
  {
    title: 'Maze Game',
    blurb: 'Find your path through a generated maze.',
    to: '/projects/maze',
  },
  {
    title: 'Chess AI',
    blurb: 'Chess against a VB.NET bot. Windows download.',
    href: '/chess-ai.zip',
  },
]

function Games() {
  return (
    <main className="page">
      <h2>Games</h2>
      <ul className="grid">
        {GAMES.map((game) => (
          <li className="card" key={game.title}>
            <h3>{game.title}</h3>
            <p>{game.blurb}</p>
            {game.href ? (
              <a className="btn" href={game.href} download>Download</a>
            ) : (
              <Link className="btn" to={game.to}>Open</Link>
            )}
          </li>
        ))}
      </ul>
    </main>
  )
}

export default Games
