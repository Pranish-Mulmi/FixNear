import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import { roleHome } from '../utils.js';

// Guards a route group. Not signed in -> login (remembering where we were);
// signed in with the wrong role -> that role's own home.
export default function RequireRole({ roles, children }) {
  const { user } = useAuth();
  const loc = useLocation();
  if (!user) {
    const to = roles.includes('admin') && !roles.includes('customer') ? '/admin/login' : '/login';
    return <Navigate to={to} replace state={{ from: loc.pathname + loc.search }} />;
  }
  if (!roles.includes(user.role)) return <Navigate to={roleHome(user.role)} replace />;
  return children;
}
