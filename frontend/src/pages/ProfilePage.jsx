import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { postJSON } from '../api';
import GameTable from '../components/GameTable';

function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');

  // runs once, after the first render
  useEffect(() => {
    async function load() {
      try {
        const { status, data } = await postJSON('/api/profile', {}, true);
        if (status === 200) {
          setProfile(data);
        } else {
          setError(data.error);
        }
      } catch (e) {
        setError('Could not reach the server.');
      }
    }
    load();
  }, []);

  if (error) return <div className="container"><p className="error">{error}</p></div>;
  if (!profile) return <div className="container"><p>Loading...</p></div>;

  const { user, stats, highScores, recentGames } = profile;

  return (
    <div className="container">
      <h1>Profile</h1>
      <p><strong>Name:</strong> {user.firstName} {user.lastName}</p>
      <p><strong>Username:</strong> {user.login}</p>
      <p><strong>Email:</strong> {user.email || 'n/a'}</p>
      {user.createdAt && (
        <p><strong>Member since:</strong> {new Date(user.createdAt).toLocaleDateString()}</p>
      )}

      <h2>Stats</h2>
      <div className="stats">
        <div><span>{stats.gamesPlayed}</span> games played</div>
        <div><span>{stats.accuracy}%</span> accuracy ({stats.totalCorrect}/{stats.totalQuestions})</div>
        <div><span>{stats.currentStreak}</span> day streak</div>
        <div><span>{stats.longestStreak}</span> longest streak</div>
        <div><span>{highScores.outline}</span> best outline score</div>
        <div><span>{highScores.flag}</span> best flag score</div>
      </div>

      <h2>Recent Games</h2>
      <GameTable games={recentGames} />
      <p><Link to="/history">View full history</Link></p>
    </div>
  );
}

export default ProfilePage;
