import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext.jsx';
import { ErrorBox, Icon } from '../../components/ui.jsx';
import { roleHome } from '../../utils.js';

export default function AdminLogin() {
  const { user, loginAdmin } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={roleHome(user.role)} replace />;

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!email || !password) return setError('Enter your email and password.');
    setBusy(true);
    try { await loginAdmin(email, password); nav('/admin', { replace: true }); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  return (
    <div className="login-wrap">
      <form className="card login" onSubmit={submit} noValidate>
        <div className="brand"><span className="logo"><Icon name="bag" size={16} /></span><div><b>FixNear</b><small>Admin Console</small></div></div>
        <p className="muted sm">Sign in with an admin account to manage the platform.</p>
        <label htmlFor="ae">Email</label>
        <input id="ae" type="email" autoComplete="username" placeholder="admin@fixnear.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="ap">Password</label>
        <input id="ap" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <ErrorBox message={error} />}
        <button className="btn primary wide" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
}
