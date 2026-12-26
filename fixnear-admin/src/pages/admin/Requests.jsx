import { useState } from 'react';
import { api } from '../../api.js';
import { useAsync, useDebounced } from '../../hooks.js';
import { Async, Filters, PageHead, ReqPill } from '../../components/ui.jsx';
import { categoryLabel, refObj, ticketLabel } from '../../utils.js';

const OPTS = [['', 'All'], ['pending', 'Pending'], ['accepted', 'In Progress'], ['completed', 'Completed']];

export default function AdminRequests() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const s = useAsync(() => {
    const p = new URLSearchParams();
    if (status) p.set('status', status);
    if (q) p.set('search', q);
    return api(`/admin/requests?${p}`);
  }, [status, q]);
  return (
    <>
      <PageHead title="Service Requests" sub="Active home repair tickets across the Kathmandu Valley." />
      <Filters options={OPTS} value={status} onChange={setStatus} search={search} onSearch={setSearch} placeholder="Search ticket, area, provider…" />
      <section className="card flush">
        <Async state={s}>{(rows) => (
          <table className="tbl">
            <thead><tr><th>Ticket ID</th><th>Service</th><th>Customer &amp; Area</th><th>Provider</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r._id}><td className="strong">{ticketLabel(r.ticketNo)}</td><td>{r.title || categoryLabel(r.category)}</td>
                  <td className="muted">{refObj(r.customerId)?.name || 'Customer'} · {r.address}</td>
                  <td className={r.providerId ? '' : 'muted'}>{refObj(r.providerId)?.businessName || 'Unassigned'}</td><td><ReqPill status={r.status} /></td></tr>
              ))}
              {!rows.length && <tr><td colSpan="5" className="empty">No requests match.</td></tr>}
            </tbody>
          </table>
        )}</Async>
      </section>
    </>
  );
}
