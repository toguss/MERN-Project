import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { postJSON } from '../api';

function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');   // from /reset-password?token=...

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (password !== confirm) {
      setMessage('Passwords do not match.');
      return;
    }
    try {
      const { status, data } = await postJSON('/api/resetpassword', { token, password });
      if (status === 200) {
        setDone(true);
        setMessage(data.message);
      } else {
        setMessage(data.error);
      }
    } catch (error) {
      setMessage('Could not reach the server.');
    }
  }

  if (!token) {
    return (
      <div className="container">
        <h1>Reset Password</h1>
        <p className="error">This link is missing its token.</p>
        <Link to="/forgot-password">Request a new reset link</Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="container">
        <h1>Password Updated</h1>
        <p className="success">{message}</p>
        <Link to="/">Go to Login</Link>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>Reset Password</h1>
      <form onSubmit={handleSubmit}>
        <input type="password" required minLength={6} placeholder="New password (6+ characters)"
               value={password} onChange={(e) => setPassword(e.target.value)} />
        <input type="password" required placeholder="Confirm new password"
               value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <button type="submit">Set New Password</button>
      </form>
      {message && <p className="error">{message}</p>}
    </div>
  );
}

export default ResetPasswordPage;
