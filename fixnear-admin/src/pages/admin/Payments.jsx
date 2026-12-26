import { useState } from 'react';
import { api } from '../../api.js';
import { useAsync, useDebounced } from '../../hooks.js';
import { Async, Filters, PageHead, Pill, Stat } from '../../components/ui.jsx';
import { fmtNPR, ticketLabel } from '../../utils.js';

const OPTS = [['', 'All'], ['held', 'Held'], ['released', 'Released'], ['refunded', 'Refunded']];
const TONE = { Held: 'amber', Released: 'blue', Refunded: 'gray' };

export default function Payments() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const s = useAsync(() => {
    const p = new URLSearchParams();
    if (status) p.set('status', status);
    if (q) p.set('search', q);
    return api(`/admin/payments?${p}`);
  }, [status, q]);
  const d = s.data;
  return (
    <>
      <PageHead title="Payments" sub="Escrow deposits, platform commission, and provider settlements." />
      {d && (
        <div className="stats three">
          <Stat label="Deposits held" value={fmtNPR(d.summary.depositsHeld)} />
          <Stat label="Commission earned" value={fmtNPR(d.summary.commissionEarned)} />
          <Stat label="Provider payouts" value={fmtNPR(d.summary.providerPayouts)} />
        </div>
      )}
      <Filters options={OPTS} value={status} onChange={setStatus} search={search} onSearch={setSearch} placeholder="Search ID, ticket, or customer…" />
      <section className="card flush">
        <Async state={s}>{({ items }) => (
          <table className="tbl">
            <thead><tr><th>Transaction ID</th><th>Ticket</th><th>Customer</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>
              {items.map((t) => (
                <tr key={t.id}><td className="strong">{t.id}</td><td className="muted">{ticketLabel(t.ticketNo)}</td><td>{t.customer}</td><td>{fmtNPR(t.amount)}</td><td><Pill tone={TONE[t.status]}>{t.status}</Pill></td></tr>
              ))}
              {!items.length && <tr><td colSpan="5" className="empty">No transactions match.</td></tr>}
            </tbody>
          </table>
        )}</Async>
      </section>
    </>
  );
}
