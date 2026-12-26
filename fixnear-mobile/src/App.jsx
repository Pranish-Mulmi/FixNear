import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth/AuthContext.jsx';
import { roleHome } from './utils.js';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import customerRoutes from './routes/CustomerRoutes.jsx';
import providerRoutes from './routes/ProviderRoutes.jsx';

function Index() {
  const { user } = useAuth();
  return <Navigate to={user ? roleHome(user.role) : '/login'} replace />;
}
// Unknown path, or a role whose routes are not part of this build.
function Missing() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  if (!user) return <Navigate to="/login" replace />;
  if (pathname !== roleHome(user.role)) return <Navigate to={roleHome(user.role)} replace />;
  return (
    <div className="mob"><div className="phone-wrap"><div className="screen no-tabbar center" style={{ paddingTop: 80 }}>
      <h2>Not available</h2><p className="muted" style={{ margin: '8px 0 20px' }}>This part of FixNear is not included in this build.</p>
      <button className="btn" onClick={logout}>Log out</button>
    </div></div></div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      {typeof customerRoutes === 'function' && customerRoutes()}
      {typeof providerRoutes === 'function' && providerRoutes()}
      <Route path="*" element={<Missing />} />
    </Routes>
  );
}
