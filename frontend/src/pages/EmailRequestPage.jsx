import { useState } from 'react';
import { Link } from 'react-router-dom';
import { postJSON } from '../api';

function EmailRequestPage({ title, endpoint, buttonText }) {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage('');
    try {
      const { status, data } = await postJSON(endpoint, { email });
      if (status === 200) {
        setIsError(false);
        setMessage(data.message);
      } else {
        setIsError(true);
        setMessage(data.error);
      }
    } catch (error) {
      setIsError(true);
      setMessage('Could not reach the server.');
    }
  }

  return (
    <div className="container">
      <h1>{title}</h1>
      <form onSubmit={handleSubmit}>
        <input type="email" required placeholder="Email address"
               value={email} onChange={(e) => setEmail(e.target.value)} />
        <button type="submit">{buttonText}</button>
      </form>
      {message && <p className={isError ? 'error' : 'success'}>{message}</p>}
      <Link to="/">Back to Login</Link>
    </div>
  );
}

export default EmailRequestPage;
