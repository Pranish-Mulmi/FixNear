import { Link } from 'react-router-dom';
import Icon from './icons.jsx';
import { initials } from '../utils.js';

// Avatar head + menu rows. rows: [{to?, onClick?, icon, label, hint?, danger?}]
export function ProfileHead({ name, sub, badgeIcon, children }) {
  return (
    <div className="profile-head">
      <div className="avatar-lg">{initials(name)}{badgeIcon && <span className="avatar-badge"><Icon name={badgeIcon} size={12} /></span>}</div>
      <h2>{name}</h2>{sub && <div className="sub">{sub}</div>}{children}
    </div>
  );
}
export function MenuList({ rows }) {
  return (
    <div className="card list menu">
      {rows.map((r) => {
        const inner = <><span className="ic-chip round"><Icon name={r.icon} size={18} /></span><span className="row-main"><b>{r.label}</b></span>{r.hint != null && <span className="hint">{r.hint}</span>}<Icon name="chev" size={16} className="chev" /></>;
        return r.to ? <Link key={r.label} to={r.to} className={`row${r.danger ? ' danger' : ''}`}>{inner}</Link> : <button key={r.label} onClick={r.onClick} className={`row${r.danger ? ' danger' : ''}`}>{inner}</button>;
      })}
    </div>
  );
}
export const AppVersion = () => <div className="app-version">FIXNEAR V2.4.0 • SECURE • ENCRYPTED</div>;
