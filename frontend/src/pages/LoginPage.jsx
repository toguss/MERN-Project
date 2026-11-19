import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { postJSON } from '../api';
import { saveSession } from '../auth';

function LoginPage() {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const navigate = useNavigate();

  // the email link redirects here as /?verified=1 or /?verified=0
  const [searchParams] = useSearchParams();
  const verified = searchParams.get('verified');

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage('');
    setNeedsVerification(false);

    try {
      const { status, data } = await postJSON('/api/login', { login, password });

      if (status === 200) {
        saveSession(
          { id: data.id, firstName: data.firstName, lastName: data.lastName, login: data.login },
          data.accessToken
        );
        navigate('/quiz');
      } else if (status === 403) {
        setMessage(data.error);
        setNeedsVerification(true);
      } else if (status === 400) {
        setMessage(data.error);
      } else {
        // 401: wrong username/password -> generic failure page
        navigate('/login-failed');
      }
    } catch (error) {
      setMessage('Could not reach the server.');
    }
  }

  return (
    <div className="container">
      <h1>GeoGame Login</h1>

      {verified === '1' && <p className="success">Email verified! You can now log in.</p>}
      {verified === '0' && (
        <p className="error">
          That verification link is invalid or expired.{' '}
          <Link to="/resend-verification">Send a new one</Link>
        </p>
      )}

      <form onSubmit={handleSubmit}>
        <input
          placeholder="Username or email"
          value={login}
          onChange={(e) => setLogin(e.target.value)}
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit">Log In</button>
      </form>

      {message && <p className="error">{message}</p>}
      {needsVerification && (
        <p><Link to="/resend-verification">Resend verification email</Link></p>
      )}

      <p>No account? <Link to="/register">Register</Link></p>
      <p><Link to="/forgot-password">Forgot your password?</Link></p>
      <p><Link to="/leaderboard">View the leaderboard</Link></p>
    </div>
  );
}

export default LoginPage;
