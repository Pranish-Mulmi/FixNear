import { NavLink, Outlet, useLocation } from 'react-router-dom';
import Icon from './icons.jsx';
import { NotificationsProvider, useNotifications } from './Notifications.jsx';

// Phone-column frame with the 3-tab bottom nav. Tabs: [{to,icon,label,end?,also?:[prefixes],badge?}]
function Tabs({ tabs }) {
  const { unread } = useNotifications();
  const { pathname } = useLocation();
  return (
    <nav className="tabbar" aria-label="Main">
      {tabs.map((t) => {
        const active = pathname === t.to || (!t.end && pathname.startsWith(t.to + '/')) || (t.also || []).some((p) => pathname.startsWith(p));
        return (
          <NavLink key={t.to} to={t.to} className={`tab-item${active ? ' active' : ''}`} aria-current={active ? 'page' : undefined}>
            <span className="tab-ic"><Icon name={t.icon} size={20} />{t.badge && unread > 0 && <i className="badge-dot" aria-label={`${unread} unread`} />}</span>
            <span>{t.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

// Layout route element: wraps pages in the phone frame; `tabs` omitted -> no tab bar (flow screens).
export function Shell({ children }) {
  return <div className="mob"><NotificationsProvider><div className="phone-wrap">{children || <Outlet />}</div></NotificationsProvider></div>;
}
export function TabsLayout({ tabs }) {
  return <><Outlet /><Tabs tabs={tabs} /></>;
}
export default Shell;
