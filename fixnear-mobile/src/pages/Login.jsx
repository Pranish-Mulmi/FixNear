import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { roleHome } from '../utils.js';
import Icon from '../components/icons.jsx';
import Logo from '../components/Logo.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [tab, setTab] = useState('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [wrongRole, setWrongRole] = useState(null);
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={roleHome(user.role)} replace />;

  async function submit(e) {
    e.preventDefault(); setError(''); setWrongRole(null);
    if (!email || !password) return setError('Enter your email and password.');
    setBusy(true);
    try {
      const u = await login(email, password, tab);
      const from = loc.state?.from;
      const ok = from && ((u.role === 'customer' && !from.startsWith('/provider') && !from.startsWith('/admin')) || (u.role === 'provider' && from.startsWith('/provider')));
      nav(ok ? from : roleHome(u.role), { replace: true });
    } catch (err) {
      if (err.status === 403 && err.data?.actualRole) { setWrongRole(err.data.actualRole); setError(`This account is registered as a ${err.data.actualRole}, not a ${tab}.`); }
      else setError(err.message);
    } finally { setBusy(false); }
  }
  return (
    <div className="mob"><div className="phone-wrap">
      <header className="hdr"><span style={{ flex: 1 }} /><Logo /></header>
      <div className="screen no-tabbar">
        <div className="auth-hero"><span className="badge"><Icon name="toolbox" size={22} /></span><h1>Welcome to FixNear</h1><p>Calm, reliable domestic repair at your door</p></div>
        <form className="card" onSubmit={submit} noValidate>
          <div className="seg" role="tablist">{['customer', 'provider'].map((t) => <button type="button" key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => { setTab(t); setError(''); setWrongRole(null); }}>{t === 'customer' ? 'Customer' : 'Provider'}</button>)}</div>
          <label className="field-label" htmlFor="email">Email address</label>
          <input id="email" className="field" type="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label className="field-label" htmlFor="password">Password</label>
          <input id="password" className="field" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
          {error && <div className="auth-err" role="alert">{error}{wrongRole && wrongRole !== 'admin' && <div><button type="button" className="link" onClick={() => { setTab(wrongRole); setError(''); setWrongRole(null); }}>Switch to the {wrongRole} tab</button></div>}</div>}
          <button className="btn" disabled={busy} style={{ marginTop: 22 }}>{busy ? 'Signing in…' : 'Continue'}<Icon name="arrow" size={16} /></button>
        </form>
        <p className="center muted small" style={{ marginTop: 18 }}>New to FixNear? <Link className="link" to="/register">Create an account</Link></p>
      </div>
    </div></div>
  );
}
