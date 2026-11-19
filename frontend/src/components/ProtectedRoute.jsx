import { Navigate, Outlet } from 'react-router-dom';
import { getSession } from '../auth';
import NavBar from './NavBar';

function ProtectedRoute() {
  if (!getSession()) {
    return <Navigate to="/" replace />;
  }
  return (
    <>
      <NavBar />
      <Outlet />
    </>
  );
}

export default ProtectedRoute;
