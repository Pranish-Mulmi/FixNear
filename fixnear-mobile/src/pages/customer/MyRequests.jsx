import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { useAsync } from '../../hooks.js';
import Header from '../../components/Header.jsx';
import Icon, { CAT_ICON } from '../../components/icons.jsx';
import { Async, Empty, StatusPill } from '../../components/ui.jsx';
import { categoryLabel, ticketId } from '../../utils.js';

export default function MyRequests() {
  const state = useAsync(() => api('/requests/mine'), []);
  return (
    <>
      <Header />
      <div className="screen">
        <Async state={state} empty={(d) => (!d || !d.length) && <Empty icon="toolbox">No requests yet.<div style={{ marginTop: 10 }}><Link className="link" to="/new">Start a new request</Link></div></Empty>}>
          {(list) => (
            <>
              <div className="page-title" style={{ alignItems: 'baseline' }}><h1>My requests</h1><span className="muted small">{list.length} Total</span></div>
              <div className="card list">
                {list.map((r) => {
                  const due = r.status === 'pending' && !r.depositPaid ? 'Deposit due' : r.status === 'completed' && !r.finalPaid ? 'Payment due' : null;
                  return (
                    <Link key={r._id} to={`/requests/${r._id}`} className="row">
                      <span className="ic-chip"><Icon name={CAT_ICON[r.category]} size={18} /></span>
                      <span className="row-main"><b>{r.aiIssue || categoryLabel(r.category)}</b><small className="mono">{ticketId(r)}{due && <span style={{ color: 'var(--red)', fontFamily: 'inherit', fontWeight: 600 }}> · {due}</span>}</small></span>
                      <StatusPill status={r.status} /><Icon name="chev" size={16} className="chev" />
                    </Link>
                  );
                })}
              </div>
            </>
          )}
        </Async>
      </div>
    </>
  );
}
