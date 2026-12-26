import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { useAsync } from '../../hooks.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import Header from '../../components/Header.jsx';
import Icon, { CAT_ICON } from '../../components/icons.jsx';
import { Async, Empty, StatusPill } from '../../components/ui.jsx';
import { categoryLabel, greeting, ticketId } from '../../utils.js';

export default function Dashboard() {
  const { user } = useAuth();
  const state = useAsync(() => api('/requests/mine'), []);
  return (
    <>
      <Header />
      <div className="screen">
        <div className="eyebrow">Welcome back</div>
        <h1 className="big-title">{greeting()}, {(user.name || '').split(' ')[0]}</h1>
        <Link to="/new" className="btn" style={{ marginTop: 0 }}><Icon name="plus" size={20} />New request</Link>
        <Async state={state}>
          {(list) => {
            const active = list.filter((r) => ['pending', 'accepted'].includes(r.status)).length;
            const done = list.filter((r) => r.status === 'completed').length;
            return (
              <>
                <div className="tiles">
                  <Link to="/requests" className="tile"><span className="tile-ic"><Icon name="usersp" size={16} /></span><span className="num">{active}</span><span className="lbl">Active requests</span></Link>
                  <div className="tile"><span className="tile-ic"><Icon name="checkc" size={16} /></span><span className="num">{done}</span><span className="lbl">Completed</span></div>
                </div>
                <div className="section-h">Recent requests</div>
                {!list.length ? <Empty icon="toolbox">No requests yet. Tap New request to get started.</Empty> : (
                  <div className="card list">
                    {list.slice(0, 4).map((r) => (
                      <Link key={r._id} to={`/requests/${r._id}`} className="row">
                        <span className="ic-chip round"><Icon name={CAT_ICON[r.category]} size={18} /></span>
                        <span className="row-main"><b>{r.aiIssue || categoryLabel(r.category)}</b></span>
                        <StatusPill status={r.status} />
                      </Link>
                    ))}
                  </div>
                )}
              </>
            );
          }}
        </Async>
      </div>
    </>
  );
}
