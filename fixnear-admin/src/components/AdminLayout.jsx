import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { Icon } from './ui.jsx';

const LINKS = [
  ['/admin', 'overview', 'Overview', true], ['/admin/requests', 'requests', 'Requests'], ['/admin/providers', 'providers', 'Providers'],
  ['/admin/commission', 'commission', 'Commission'], ['/admin/payments', 'payments', 'Payments'],
];

export default function AdminLayout() {
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);
  const box = useRef();
  useEffect(() => {
    const h = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, []);
  return (
    <div className="shell">
      <aside className="side">
        <div className="brand"><span className="logo"><Icon name="bag" size={16} /></span><div><b>FixNear</b><small>Admin Console</small></div></div>
        <nav>
          {LINKS.map(([to, ic, label, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav${isActive ? ' active' : ''}`}><Icon name={ic} />{label}</NavLink>
          ))}
        </nav>
        <div className="profile" ref={box}>
          {open && <div className="menu" role="menu"><button role="menuitem" onClick={logout}>Sign out</button></div>}
          <button className="nav" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}><Icon name="profile" />Admin Profile</button>
        </div>
      </aside>
      <main className="main"><div className="page"><Outlet /></div></main>
    </div>
  );
}
