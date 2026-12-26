import { Link, useNavigate } from 'react-router-dom';
import Icon from './icons.jsx';
import Logo from './Logo.jsx';

// Header: logo left + avatar right (root tab pages), or back arrow + title with logo/avatar on the right (inner pages).
export default function Header({ title, back = false, to, profilePath = '/profile', right }) {
  const nav = useNavigate();
  const goBack = () => (to ? nav(to) : window.history.length > 1 ? nav(-1) : nav('/'));
  return (
    <header className="hdr">
      {back ? <button className="hdr-back" onClick={goBack} aria-label="Back"><Icon name="back" size={22} /></button> : <Link to="/" className="hdr-logo" aria-label="FixNear"><Logo /></Link>}
      {back && <div className="hdr-title">{title}</div>}
      <div className="hdr-right">
        {back && <Logo size={18} />}
        {right}
        <Link to={profilePath} className="avatar-chip" aria-label="Profile"><Icon name="user" size={16} /></Link>
      </div>
    </header>
  );
}
