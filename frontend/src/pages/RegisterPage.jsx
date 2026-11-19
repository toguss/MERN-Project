import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { postJSON } from '../api';

function RegisterPage() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const { status, data } = await postJSON('/api/register', {
        firstName,
        lastName,
        login,
        password,
      });

      if (status === 201) {
        alert('Account created! You can now log in.');
        navigate('/');
      } else {
        setMessage(data.error);
      }
    } catch (error) {
      setMessage('Could not reach the server.');
    }
  }

  return (
    <div className="container">
      <h1>Register</h1>
      <form onSubmit={handleSubmit}>
        <input placeholder="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
        <input placeholder="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
        <input placeholder="Username" value={login} onChange={(e) => setLogin(e.target.value)} />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="submit">Create Account</button>
      </form>
      {message && <p className="error">{message}</p>}
      <p>
        Already have an account? <Link to="/">Log in</Link>
      </p>
    </div>
  );
}

export default RegisterPage;
