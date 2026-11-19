import { Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import LoginFailedPage from './pages/LoginFailedPage';
import EmailRequestPage from './pages/EmailRequestPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import LeaderboardPage from './pages/LeaderboardPage';
import QuizPage from './pages/QuizPage';
import ProfilePage from './pages/ProfilePage';
import HistoryPage from './pages/HistoryPage';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <Routes>
      {/* public pages */}
      <Route path="/" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/login-failed" element={<LoginFailedPage />} />
      <Route
        path="/forgot-password"
        element={
          <EmailRequestPage
            title="Forgot Password"
            endpoint="/api/forgotpassword"
            buttonText="Send Reset Link"
          />
        }
      />
      <Route
        path="/resend-verification"
        element={
          <EmailRequestPage
            title="Resend Verification Email"
            endpoint="/api/resendverification"
            buttonText="Resend"
          />
        }
      />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/leaderboard" element={<LeaderboardPage />} />

      {/* logged-in pages: ProtectedRoute wraps them all */}
      <Route element={<ProtectedRoute />}>
        <Route path="/quiz" element={<QuizPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/history" element={<HistoryPage />} />
      </Route>

      {/* anything else goes to login */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
