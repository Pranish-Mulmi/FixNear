import { Link, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { useAsync } from '../../hooks.js';
import Header from '../../components/Header.jsx';
import Icon from '../../components/icons.jsx';
import Timeline from '../../components/Timeline.jsx';
import { Async, StatusPill, UrgencyPill } from '../../components/ui.jsx';
import { categoryLabel, fmtDay, fmtNPR, initials, refObj, ticketId } from '../../utils.js';
import { useStatusAction } from './actions.js';

export default function RequestDetail() {
  const { id } = useParams();
  const state = useAsync(() => api(`/requests/${id}`), [id]);
  const { busy, error, act } = useStatusAction(state.reload);
  return (
    <>
      <Header back to="/provider/requests" title="Provider Incoming" profilePath="/provider/profile" />
      <div className="screen no-tabbar" style={{ display: 'flex', flexDirection: 'column' }}>
        <Async state={state}>
          {(r) => {
            const cust = refObj(r.customerId);
            const payout = r.providerSettlement != null ? Number(r.price || 0) - Number(r.commissionAmount || 0) : r.price;
            return (
              <>
                <h1 className="big-title" style={{ fontSize: 24, margin: '4px 0 2px' }}>Request details</h1>
                <p className="muted small" style={{ marginBottom: 14 }}>Incoming on-demand service request</p>
                <div className="card">
                  <div className="row-between" style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center', minWidth: 0 }}><span className="av">{initials(cust?.name)}</span><div style={{ minWidth: 0 }}><b>{cust?.name || 'Customer'}</b><div className="muted small">Verified Resident</div></div></div>
                    {r.aiUrgency === 'High' ? <UrgencyPill urgency="High" provider /> : <StatusPill status={r.status} />}
                  </div>
                  <div className="row-between" style={{ background: 'var(--soft)', borderRadius: 10, padding: '9px 12px', fontSize: 13, fontWeight: 500 }}>
                    <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Icon name="bolt" size={14} />{categoryLabel(r.category)}</span><span className="mono muted" style={{ fontSize: 11 }}>{ticketId(r)}</span>
                  </div>
                  <div className="quote"><small><Icon name="quote" size={12} />Reported issue</small>"{r.description || r.aiIssue}"</div>
                  {r.photoUrl && <img className="photo-prev" style={{ marginBottom: 14 }} src={r.photoUrl} alt="Customer upload" />}
                  <div className="d-row"><Icon name="cal" size={20} /><div><small>Scheduled window</small><b>{fmtDay(r.scheduledDate, true)} • {r.scheduledTime}</b></div></div>
                  <div className="d-row"><Icon name="pin" size={20} /><div><small>Service location</small><b>{r.address}</b></div></div>
                  <div className="payout"><span className="ic-chip"><Icon name="money" size={18} /></span><div><small className="muted" style={{ fontSize: 11.5 }}>Estimated provider payout</small><div><b>{fmtNPR(payout)}</b> <span className="muted small">(Guaranteed base)</span></div></div></div>
                  <div className="map-ph"><Icon name="pin" size={24} />{r.address}</div>
                </div>
                {['accepted', 'completed'].includes(r.status) && <div className="card"><div className="d-tags"><StatusPill status={r.status} /></div><Timeline r={r} /></div>}
                {error && <div className="error-box" role="alert">{error}</div>}
                {r.status === 'completed' && !r.finalPaid && <div className="info-box">Completed. Waiting for the customer to pay {fmtNPR(r.finalAmount)}.</div>}
                {r.billId && <Link className="btn btn-soft" to={`/provider/bills/${r.billId}`}><Icon name="receipt" size={18} />View bill</Link>}
                {r.status === 'pending' && (
                  <div className="sticky-actions"><div className="btn-row" style={{ marginTop: 0 }}>
                    <button className="btn btn-line" disabled={!!busy} onClick={() => act(id, 'declined')}>Decline</button>
                    <button className="btn" disabled={!r.depositPaid || !!busy} onClick={() => act(id, 'accepted')}>{r.depositPaid ? 'Accept' : 'Accept'}</button>
                  </div>{!r.depositPaid && <div className="info-box center">Waiting for customer deposit</div>}</div>
                )}
                {r.status === 'accepted' && <div className="sticky-actions"><button className="btn" disabled={!!busy} style={{ marginTop: 0 }} onClick={() => act(id, 'completed')}>Mark completed</button></div>}
              </>
            );
          }}
        </Async>
      </div>
    </>
  );
}
