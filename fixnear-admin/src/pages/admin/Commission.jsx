import { api } from '../../api.js';
import { useAsync } from '../../hooks.js';
import { Async, BarChart, Icon, Legend, PageHead, Stat } from '../../components/ui.jsx';
import { fmtDate, fmtNPR, ticketId, ticketLabel } from '../../utils.js';

export default function Commission() {
  const s = useAsync(() => api('/admin/commission'), []);
  return (
    <>
      <PageHead title="Commission & Earnings" sub="Platform fee summary and completed booking settlements"><span className="tag"><Icon name="calendar" size={13} />Last 30 days</span></PageHead>
      <Async state={s}>{(d) => (
        <>
          <div className="stats three">
            <Stat label="Gross volume" value={fmtNPR(d.grossVolume)} />
            <Stat label="Platform commission (5%)" value={fmtNPR(d.platformRevenue)} tone="amber" />
            <Stat label="Provider payouts" value={fmtNPR(d.providerSettlements)} />
          </div>
          <section className="card">
            <div className="card-head"><div><h2>Weekly Commission</h2><p>5% platform fee collected vs. provider settlement (each series scaled to its own peak)</p></div>
              <Legend items={[['var(--amber)', 'Commission (5%)'], ['var(--blue)', 'Provider payouts']]} /></div>
            <BarChart grid scale="each" fmt={fmtNPR} data={d.weekly || []} labelKey="label" series={[{ key: 'commission', color: 'var(--amber)', label: 'Commission' }, { key: 'payouts', color: 'var(--blue)', label: 'Payouts' }]} />
          </section>
          <section className="card">
            <div className="card-head"><h2>Completed Bookings</h2><span className="muted sm">Showing {Math.min(5, (d.ledger || []).length)} recent settlements</span></div>
            <table className="tbl">
              <thead><tr><th>Ticket ID</th><th>Date</th><th className="r">Total</th><th className="r">5% Commission</th><th className="r">Provider Payout</th></tr></thead>
              <tbody>
                {(d.ledger || []).slice(0, 5).map((l) => (
                  <tr key={l.id}><td className="strong">{l.ticketNo ? ticketLabel(l.ticketNo) : ticketId(l.id)}</td><td className="muted">{fmtDate(l.date)}</td>
                    <td className="r">{fmtNPR(l.price)}</td><td className="r amber">{fmtNPR(l.commission)}</td><td className="r">{fmtNPR(l.providerSettlement)}</td></tr>
                ))}
                {!(d.ledger || []).length && <tr><td colSpan="5" className="empty">No completed bookings yet.</td></tr>}
              </tbody>
            </table>
          </section>
        </>
      )}</Async>
    </>
  );
}
