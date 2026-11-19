function GameTable({ games }) {
  if (games.length === 0) {
    return <p>No games played yet.</p>;
  }

  return (
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Mode</th>
          <th>Score</th>
          <th>Correct</th>
          <th>Best run</th>
          <th>Time</th>
        </tr>
      </thead>
      <tbody>
        {games.map((g) => (
          <tr key={g.id}>
            <td>{new Date(g.playedAt).toLocaleString()}</td>
            <td>{g.mode}</td>
            <td>{g.score}</td>
            <td>{g.correct}/{g.total}</td>
            <td>{g.bestRun}</td>
            <td>{g.durationSec}s</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default GameTable;
