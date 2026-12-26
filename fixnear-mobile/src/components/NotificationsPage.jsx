import { useNavigate } from 'react-router-dom';
import { useNotifications } from './Notifications.jsx';
import Header from './Header.jsx';
import { Empty, ErrorBox, Loading, PageTitle } from './ui.jsx';
import { timeAgo } from '../utils.js';

// requestBase: '/requests' (customer) or '/provider/requests' (provider)
export default function NotificationsPage({ requestBase, backTo, profilePath }) {
  const { items, unread, loading, error, markRead, markAll, refresh } = useNotifications();
  const nav = useNavigate();
  const open = (n) => { if (!n.read) markRead(n._id); if (n.requestId) nav(`${requestBase}/${n.requestId}`); };
  return (
    <>
      <Header back to={backTo} title="Notifications" profilePath={profilePath} />
      <div className="screen no-tabbar">
        <PageTitle right={unread > 0 ? <button className="link" onClick={markAll}>Mark all read</button> : null}>Notifications</PageTitle>
        {loading && <Loading />}
        {error && !items.length && <ErrorBox message={error} onRetry={refresh} />}
        {!loading && !error && !items.length && <Empty icon="bell">You're all caught up.</Empty>}
        {items.length > 0 && (
          <div className="card list">
            {items.map((n) => (
              <button key={n._id} className={`row notif${n.read ? '' : ' unread'}`} onClick={() => open(n)}>
                <span className="nt-dot" />
                <span className="row-main"><b>{n.title}</b><small>{n.body}</small><small className="faint">{timeAgo(n.createdAt)}</small></span>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
