import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { PageLoading } from './Feedback.jsx';

/** Shows its children only to a logged-in user; anyone else goes to /login and comes back after. */
export function RequireAuth({ children }) {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) return <PageLoading />;
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return children;
}

/** For the login and sign-up pages: a logged-in user is sent on to the app instead. */
export function GuestOnly({ children }) {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) return <PageLoading />;
  if (user) return <Navigate to={location.state?.from ?? '/'} replace />;
  return children;
}
