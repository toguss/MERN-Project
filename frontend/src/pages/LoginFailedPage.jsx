import { Link } from 'react-router-dom';

function LoginFailedPage() {
  return (
    <div className="container">
      <h1>Login Failed</h1>
      <p className="error">
        We could not log you in. Please check your credentials and try again.
      </p>
      <Link to="/">Back to Login</Link>
    </div>
  );
}

export default LoginFailedPage;
