import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { useAsync } from '../../hooks.js';
import { Async, BarChart, Icon, Legend, PageHead, ReqPill, Stat } from '../../components/ui.jsx';
import { categoryLabel, fmtNPR, refObj, ticketLabel } from '../../utils.js';

export default function Overview() {
  const s = useAsync(() => api('/admin/overview'), []);
  return (
    <>
      <PageHead title="Overview" sub="Kathmandu Valley operations summary"><span className="tag"><Icon name="calendar" size={13} />Last 7 days</span></PageHead>
      <Async state={s}>{(d) => (
        <>
          <div className="stats four">
            <Stat label="Total requests" value={Number(d.totalRequests).toLocaleString('en-US')} />
            <Stat label="Active providers" value={d.activeProviders} />
            <Stat label="Pending verifications" value={d.pendingVerification} />
            <Stat label="Commission earned" value={fmtNPR(d.commissionEarned)} />
          </div>
          <section className="card">
            <div className="card-head"><div><h2>Weekly Demand</h2><p>Service requests vs. completed jobs across the valley</p></div>
              <Legend items={[['var(--amber)', 'Requested'], ['var(--blue)', 'Completed']]} /></div>
            <BarChart data={d.weekly || []} labelKey="day" series={[{ key: 'requested', color: 'var(--amber)', label: 'Requested' }, { key: 'completed', color: 'var(--blue)', label: 'Completed' }]} />
          </section>
          <section className="card">
            <div className="card-head"><h2>Recent requests</h2><Link className="more" to="/admin/requests">View all</Link></div>
            <table className="tbl">
              <thead><tr><th>Ticket ID</th><th>Category</th><th>Customer</th><th>Status</th><th className="r">Amount</th></tr></thead>
              <tbody>
                {(d.recent || []).slice(0, 5).map((r) => (
                  <tr key={r._id}><td className="strong">{ticketLabel(r.ticketNo)}</td><td>{categoryLabel(r.category)}</td>
                    <td className="muted">{refObj(r.customerId)?.name || 'Customer'} · {r.address}</td><td><ReqPill status={r.status} overview /></td><td className="r">{fmtNPR(r.price)}</td></tr>
                ))}
                {!(d.recent || []).length && <tr><td colSpan="5" className="empty">No requests yet.</td></tr>}
              </tbody>
            </table>
          </section>
        </>
      )}</Async>
    </>
  );
}
