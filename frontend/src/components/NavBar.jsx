import { NavLink, useNavigate } from 'react-router-dom';
import { clearSession } from '../auth';

function NavBar() {
  const navigate = useNavigate();

  function handleLogout() {
    clearSession();
    navigate('/');
  }

  return (
    <nav className="navbar">
      <span className="brand">GeoGame</span>
      <div className="nav-links">
        <NavLink to="/quiz">Play</NavLink>
        <NavLink to="/leaderboard">Leaderboard</NavLink>
        <NavLink to="/history">History</NavLink>
        <NavLink to="/profile">Profile</NavLink>
        <button onClick={handleLogout}>Log Out</button>
      </div>
    </nav>
  );
}

export default NavBar;
