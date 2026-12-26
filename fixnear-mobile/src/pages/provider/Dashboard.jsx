import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { useAsync } from '../../hooks.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import Header from '../../components/Header.jsx';
import { Async, Empty } from '../../components/ui.jsx';
import { categoryLabel, refObj } from '../../utils.js';
import { useStatusAction } from './actions.js';

export default function Dashboard() {
  const { user } = useAuth();
  const state = useAsync(async () => { const [stats, list] = await Promise.all([api('/providers/me/stats'), api('/requests/incoming')]); return { stats, list }; }, []);
  const { busy, error, act } = useStatusAction(state.reload);
  return (
    <>
      <Header profilePath="/provider/profile" />
      <div className="screen">
        <h1 className="big-title" style={{ marginTop: 10 }}>Welcome back, {(user.name || '').split(' ')[0]}</h1>
        <Async state={state}>
          {({ stats, list }) => {
            const pending = list.filter((r) => r.status === 'pending');
            return (
              <>
                <div className="tiles">
                  <Link to="/provider/requests" className="tile plain"><span className="num amber">{stats.pending}</span><span className="lbl">New requests</span></Link>
                  <div className="tile plain"><span className="num">{stats.completed}</span><span className="lbl">Completed</span></div>
                </div>
                {error && <div className="error-box" role="alert">{error}</div>}
                {!pending.length && <Empty icon="requests">No new requests right now.</Empty>}
                {pending.slice(0, 6).map((r) => (
                  <div key={r._id} className="card">
                    <Link to={`/provider/requests/${r._id}`}><div style={{ fontSize: 19, fontWeight: 600 }}>{refObj(r.customerId)?.name || 'Customer'}</div><div className="muted" style={{ fontSize: 13, margin: '2px 0 14px' }}>{r.aiIssue || categoryLabel(r.category)}</div></Link>
                    <div className="btn-row">
                      <button className="btn btn-soft btn-sm" disabled={!!busy} onClick={() => act(r._id, 'declined')}>Decline</button>
                      <button className="btn btn-sm" disabled={!r.depositPaid || !!busy} onClick={() => act(r._id, 'accepted')}>Accept</button>
                    </div>
                    {!r.depositPaid && <div className="muted small" style={{ marginTop: 8 }}>Waiting for customer deposit</div>}
                  </div>
                ))}
              </>
            );
          }}
        </Async>
      </div>
    </>
  );
}
