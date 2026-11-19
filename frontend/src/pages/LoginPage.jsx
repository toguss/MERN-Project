import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { postJSON } from '../api';

function LoginPage() {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault(); // stops the browser from reloading the page
    try {
      const { status, data } = await postJSON('/api/login', { login, password });

      if (status === 200) {
        localStorage.setItem('user_data', JSON.stringify(data));
        navigate('/quiz');
      } else {
        navigate('/login-failed');
      }
    } catch (error) {
      navigate('/login-failed');
    }
  }

  return (
    <div className="container">
      <h1>Login</h1>
      <form onSubmit={handleSubmit}>
        <input
          placeholder="Username"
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
      <p>
        No account? <Link to="/register">Register</Link>
      </p>
    </div>
  );
}

export default LoginPage;
