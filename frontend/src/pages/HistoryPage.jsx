import { useState, useEffect } from 'react';
import { postJSON } from '../api';
import GameTable from '../components/GameTable';

function HistoryPage() {
  const [mode, setMode] = useState('');      // '' = all modes
  const [page, setPage] = useState(1);
  const [history, setHistory] = useState(null);
  const [error, setError] = useState('');

  // re-runs whenever mode or page changes
  useEffect(() => {
    async function load() {
      try {
        const { status, data } = await postJSON(
          '/api/history',
          { mode, page, pageSize: 10 },
          true
        );
        if (status === 200) {
          setHistory(data);
          setError('');
        } else {
          setError(data.error);
        }
      } catch (e) {
        setError('Could not reach the server.');
      }
    }
    load();
  }, [mode, page]);

  function changeMode(e) {
    setMode(e.target.value);
    setPage(1);   // go back to the first page of the new filter
  }

  return (
    <div className="container">
      <h1>Game History</h1>

      <label>
        Mode:{' '}
        <select value={mode} onChange={changeMode}>
          <option value="">All</option>
          <option value="outline">Outlines</option>
          <option value="flag">Flags</option>
        </select>
      </label>

      {error && <p className="error">{error}</p>}
      {!history && !error && <p>Loading...</p>}

      {history && (
        <>
          <GameTable games={history.games} />
          <div className="button-row">
            <button onClick={() => setPage(page - 1)} disabled={page <= 1}>Previous</button>
            <span>Page {history.page} of {history.totalPages}</span>
            <button onClick={() => setPage(page + 1)} disabled={page >= history.totalPages}>Next</button>
          </div>
          <p>{history.totalGames} game(s) total</p>
        </>
      )}
    </div>
  );
}

export default HistoryPage;
