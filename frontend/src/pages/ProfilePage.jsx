import { useNavigate } from 'react-router-dom';

function ProfilePage() {
  // read the logged-in user saved at login
  const user = JSON.parse(localStorage.getItem('user_data'));
  const navigate = useNavigate();

  function handleLogout() {
    localStorage.removeItem('user_data');
    navigate('/');
  }

  return (
    <div className="container">
      <h1>Profile</h1>
      <p>
        <strong>Name:</strong> {user.firstName} {user.lastName}
      </p>

      <div className="button-row">
        <button onClick={() => navigate('/quiz')}>Back to Quiz</button>
        <button onClick={handleLogout}>Log Out</button>
      </div>
    </div>
  );
}

export default ProfilePage;
