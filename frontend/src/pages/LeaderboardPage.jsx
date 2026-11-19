import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { postJSON } from '../api';
import { getSession } from '../auth';
import NavBar from '../components/NavBar';

function LeaderboardPage() {
  const [mode, setMode] = useState('outline');
  const [entries, setEntries] = useState([]);
  const [error, setError] = useState('');
  const session = getSession();

  useEffect(() => {
    async function load() {
      try {
        // public endpoint: no token needed
        const { status, data } = await postJSON('/api/leaderboard', { mode, limit: 10 });
        if (status === 200) {
          setEntries(data.entries);
          setError('');
        } else {
          setError(data.error);
        }
      } catch (e) {
        setError('Could not reach the server.');
      }
    }
    load();
  }, [mode]);

  return (
    <>
      {session
        ? <NavBar />
        : <div className="container"><Link to="/">Log in to play</Link></div>}

      <div className="container">
        <h1>Leaderboard</h1>

        <div className="button-row">
          <button className={mode === 'outline' ? 'selected' : ''} onClick={() => setMode('outline')}>
            Outlines
          </button>
          <button className={mode === 'flag' ? 'selected' : ''} onClick={() => setMode('flag')}>
            Flags
          </button>
        </div>

        {error && <p className="error">{error}</p>}
        {!error && entries.length === 0 && <p>No scores yet. Be the first!</p>}

        {entries.length > 0 && (
          <table>
            <thead>
              <tr><th>Rank</th><th>Player</th><th>Score</th></tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.rank} className={session?.user.login === e.login ? 'me' : ''}>
                  <td>{e.rank}</td>
                  <td>{e.login} ({e.firstName})</td>
                  <td>{e.score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

export default LeaderboardPage;
