import { useState } from 'react';
import { Link } from 'react-router-dom';
import { postJSON } from '../api';

function RegisterPage() {
  const [form, setForm] = useState({
    firstName: '', lastName: '', login: '', email: '', password: '',
  });
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);

  // update('email') returns a handler that changes only the "email" field
  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage('');
    try {
      const { status, data } = await postJSON('/api/register', form);
      if (status === 201) {
        setMessage(data.message);
        setDone(true);
      } else {
        setMessage(data.error);
      }
    } catch (error) {
      setMessage('Could not reach the server.');
    }
  }

  if (done) {
    return (
      <div className="container">
        <h1>Almost there!</h1>
        <p className="success">{message}</p>
        <p>Didn't get the email? <Link to="/resend-verification">Resend it</Link></p>
        <Link to="/">Back to Login</Link>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>Register</h1>
      <form onSubmit={handleSubmit}>
        <input placeholder="First name" required value={form.firstName} onChange={update('firstName')} />
        <input placeholder="Last name" required value={form.lastName} onChange={update('lastName')} />
        <input placeholder="Username" required value={form.login} onChange={update('login')} />
        <input type="email" placeholder="Email" required value={form.email} onChange={update('email')} />
        <input type="password" placeholder="Password (6+ characters)" required minLength={6}
               value={form.password} onChange={update('password')} />
        <button type="submit">Create Account</button>
      </form>
      {message && <p className="error">{message}</p>}
      <p>Already have an account? <Link to="/">Log in</Link></p>
    </div>
  );
}

export default RegisterPage;
