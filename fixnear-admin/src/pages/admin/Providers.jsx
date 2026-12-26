import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { useAsync } from '../../hooks.js';
import { Async, ErrorBox, Icon, PageHead, Pill, SearchBox, useToast } from '../../components/ui.jsx';
import { categoryLabel, fmtDate } from '../../utils.js';

const TABS = [['pending', 'Pending', 'amber', 'Pending Review'], ['approved', 'Approved', 'blue', 'Approved'], ['flagged', 'Flagged', 'gray', 'Flagged']];
const docsOk = (p) => (p.documents || []).filter((d) => d.status !== 'missing' && d.status !== 'rejected').length;
const where = (p) => [p.location?.city, p.location?.area].filter(Boolean).join(', ') || '—';

export default function Providers() {
  const [tab, setTab] = useState('pending');
  const [sel, setSel] = useState(null);
  const [search, setSearch] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, show] = useToast();
  const list = useAsync(() => api(`/admin/providers?status=${tab}`), [tab]);
  const counts = useAsync(async () => {
    const r = await Promise.all(TABS.map(([k]) => api(`/admin/providers?status=${k}`).then((x) => x.length)));
    return Object.fromEntries(TABS.map(([k], i) => [k, r[i]]));
  }, []);
  const t = search.trim().toLowerCase();
  const items = (list.data || []).filter((x) => !t || `${x.businessName} ${categoryLabel(x.category)} ${where(x)}`.toLowerCase().includes(t));
  const p = items.find((x) => x._id === sel) || items[0];
  useEffect(() => { setNote(p?.verificationNote || ''); setError(''); }, [p?._id]); // eslint-disable-line

  async function decide(status) {
    setBusy(true); setError('');
    try {
      await api(`/admin/providers/${p._id}/verification`, { method: 'PATCH', body: { status, note: note.trim() || undefined } });
      show(`${p.businessName} ${status === 'approved' ? 'approved' : 'flagged'}`);
      setSel(null); await Promise.all([list.reload(true), counts.reload(true)]);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  const tone = TABS.find(([k]) => k === tab);

  return (
    <>
      <PageHead title="Provider Verification" sub="Review submitted credentials and verify local service partners.">
        <span className="tag"><i className="dot" />{counts.data?.pending ?? 0} Pending Reviews</span>
      </PageHead>
      <div className="filters">
        <div className="pills">{TABS.map(([k, l]) => (
          <button key={k} className={`chip${tab === k ? ' on' : ''}`} onClick={() => { setTab(k); setSel(null); }}>{l}<span className="count">{counts.data?.[k] ?? 0}</span></button>
        ))}</div>
        <SearchBox value={search} onChange={setSearch} placeholder="Search provider or category…" />
      </div>
      <Async state={list}>{() => (
        <div className="split">
          <div className="plist">
            {!items.length && <div className="card empty">No providers here.</div>}
            {items.map((x) => (
              <button key={x._id} className={`pcard${x._id === p?._id ? ' on' : ''}`} onClick={() => setSel(x._id)}>
                <div className="pcard-top"><h3>{x.businessName}</h3><Pill tone={tone[2]}>{tone[1]}</Pill></div>
                <div className="muted sm">{categoryLabel(x.category)}</div>
                <div className="pcard-foot"><span><Icon name="pin" size={12} />{where(x)}</span><span>{docsOk(x)}/{(x.documents || []).length} Docs</span></div>
              </button>
            ))}
          </div>
          <section className="card detail">
            {!p ? <div className="empty">Select a provider to review.</div> : (
              <>
                <div className="detail-top">
                  <div><h2>{p.businessName}</h2><p className="muted">{categoryLabel(p.category)} • {where(p)} • Applied {fmtDate(p.appliedAt || p.createdAt)}</p></div>
                  <Pill tone={tone[2]}>{tone[3]}</Pill>
                </div>
                <h4>Documents Checklist</h4>
                <div className="docs">
                  {(p.documents || []).map((d) => {
                    const ok = d.status !== 'missing' && d.status !== 'rejected';
                    return (
                      <div className="doc" key={d.label}>
                        <span className={`tick${ok ? ' ok' : ''}`}>{ok && <Icon name="check" size={11} />}</span>
                        <div className="doc-main"><b>{d.label}</b><small>{ok ? `${d.fileName} • ${d.size}` : 'Not uploaded'}</small></div>
                        <button className="btn" disabled={!ok} onClick={() => show(`Preview unavailable in demo: ${d.fileName}`)}>View</button>
                      </div>
                    );
                  })}
                  {!(p.documents || []).length && <div className="muted sm">No documents submitted.</div>}
                </div>
                <h4>Verification Notes</h4>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note about this review…" rows={3} />
                {error && <ErrorBox message={error} />}
                <div className="actions"><button className="btn" disabled={busy} onClick={() => decide('flagged')}>Flag</button><button className="btn primary" disabled={busy} onClick={() => decide('approved')}>Approve</button></div>
              </>
            )}
          </section>
        </div>
      )}</Async>
      {toast}
    </>
  );
}
