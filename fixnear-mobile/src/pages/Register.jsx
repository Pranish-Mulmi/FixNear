import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { CATEGORIES, roleHome } from '../utils.js';
import Icon from '../components/icons.jsx';
import Logo from '../components/Logo.jsx';

export default function Register() {
  const { user, register } = useAuth();
  const nav = useNavigate();
  const [role, setRole] = useState('customer');
  const [f, setF] = useState({ name: '', email: '', password: '', businessName: '', category: CATEGORIES[0].key, phone: '', ward: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={roleHome(user.role)} replace />;
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  async function submit(e) {
    e.preventDefault(); setError('');
    if (!f.name || !f.email || !f.password) return setError('Name, email and password are required.');
    if (f.password.length < 6) return setError('Password must be at least 6 characters.');
    const body = { name: f.name.trim(), email: f.email.trim().toLowerCase(), password: f.password, role };
    if (role === 'provider') {
      if (!f.businessName || !f.phone || !f.ward) return setError('Business name, phone and ward are required for providers.');
      Object.assign(body, { businessName: f.businessName.trim(), category: f.category, phone: f.phone.trim(), ward: f.ward.trim() });
    }
    setBusy(true);
    try { const u = await register(body); nav(roleHome(u.role), { replace: true }); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  const I = (id, label, props) => (<><label className="field-label" htmlFor={id}>{label}</label><input id={id} className="field" value={f[id]} onChange={set(id)} {...props} /></>);
  return (
    <div className="mob"><div className="phone-wrap">
      <header className="hdr"><Link to="/login" className="hdr-back" aria-label="Back"><Icon name="back" size={22} /></Link><span className="hdr-title">Register</span><Logo size={18} /></header>
      <div className="screen no-tabbar">
        <div className="auth-hero"><span className="badge"><Icon name="usersp" size={22} /></span><h1>Create your account</h1><p>Join FixNear as a customer or a service provider</p></div>
        <form className="card" onSubmit={submit} noValidate>
          <div className="seg" role="tablist">{['customer', 'provider'].map((r) => <button type="button" key={r} role="tab" aria-selected={role === r} className={role === r ? 'on' : ''} onClick={() => setRole(r)}>{r === 'customer' ? 'Customer' : 'Provider'}</button>)}</div>
          {I('name', 'Full name', { autoComplete: 'name', placeholder: 'Your name' })}
          {I('email', 'Email address', { type: 'email', autoComplete: 'email', placeholder: 'name@example.com' })}
          {I('password', 'Password', { type: 'password', autoComplete: 'new-password', placeholder: 'At least 6 characters' })}
          {role === 'provider' && (<>
            {I('businessName', 'Business name', { placeholder: 'e.g. Shrestha Plumbing Works' })}
            <label className="field-label" htmlFor="category">Service category</label>
            <select id="category" className="field" value={f.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select>
            {I('phone', 'Phone', { type: 'tel', placeholder: '98XXXXXXXX' })}
            {I('ward', 'Ward / area', { placeholder: 'e.g. Baluwatar, Ward 4' })}
            <div className="info-box">New providers start as pending until an admin verifies them.</div>
          </>)}
          {error && <div className="auth-err" role="alert">{error}</div>}
          <button className="btn" disabled={busy} style={{ marginTop: 22 }}>{busy ? 'Creating account…' : 'Create account'}<Icon name="arrow" size={16} /></button>
        </form>
        <p className="center muted small" style={{ marginTop: 18 }}>Already registered? <Link className="link" to="/login">Log in</Link></p>
      </div>
    </div></div>
  );
}
