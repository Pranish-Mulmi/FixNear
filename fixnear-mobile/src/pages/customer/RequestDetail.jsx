import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { useAsync } from '../../hooks.js';
import Header from '../../components/Header.jsx';
import Icon from '../../components/icons.jsx';
import Timeline from '../../components/Timeline.jsx';
import { Async, Stars, StatusPill, UrgencyPill } from '../../components/ui.jsx';
import { categoryLabel, fmtDay, fmtNPR, initials, refObj, ticketId } from '../../utils.js';

function ReviewForm({ id, onDone }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (!rating) return setError('Choose a star rating.');
    setBusy(true); setError('');
    try { await api('/reviews', { method: 'POST', body: { requestId: id, rating, comment: comment.trim() || undefined } }); onDone(); }
    catch (e) { setError(e.message); setBusy(false); }
  }
  return (
    <div className="act-card">
      <h3>Rate this service</h3>
      <div className="star-input" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" className={n <= rating ? 'on' : ''} onClick={() => setRating(n)} aria-label={`${n} star${n > 1 ? 's' : ''}`}>★</button>)}</div>
      <textarea className="field" placeholder="Tell others about your experience (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
      {error && <div className="error-box" role="alert">{error}</div>}
      <button className="btn" disabled={busy} onClick={submit}>{busy ? 'Submitting…' : 'Submit review'}</button>
    </div>
  );
}

export default function RequestDetail() {
  const { id } = useParams();
  const state = useAsync(() => api(`/requests/${id}`), [id]);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  async function cancel() {
    setBusy(true); setError('');
    try { await api(`/requests/${id}/status`, { method: 'PATCH', body: { status: 'cancelled' } }); setConfirm(false); await state.reload(true); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  return (
    <>
      <Header back to="/requests" title="Request Detail" />
      <div className="screen no-tabbar">
        <Async state={state}>
          {(r) => {
            const prov = refObj(r.providerId);
            return (
              <>
                <h1 className="big-title" style={{ fontSize: 24, margin: '4px 0 14px' }}>Request details</h1>
                <div className="card">
                  <div className="d-tags"><span>{categoryLabel(r.category)}</span>{r.aiUrgency && <UrgencyPill urgency={r.aiUrgency} />}<StatusPill status={r.status} /></div>
                  <div className="d-ticket">{ticketId(r)}</div>
                  <div className="d-issue">{r.aiIssue || categoryLabel(r.category)}</div>
                  {r.description && <div className="quote" style={{ marginTop: 0 }}><small>Your description</small>{r.description}</div>}
                  {r.photoUrl && <img className="photo-prev" style={{ marginBottom: 14 }} src={r.photoUrl} alt="Attached" />}
                  <div className="d-row"><Icon name="cal" size={20} /><div><small>Scheduled timing</small><b>{fmtDay(r.scheduledDate)}, {r.scheduledTime}</b></div></div>
                  <div className="d-row"><Icon name="pin" size={20} /><div><small>Service address</small><b>{r.address}</b></div></div>
                  {prov && (
                    <div className="prov-mini">
                      <span className="av">{initials(prov.businessName)}</span>
                      <div style={{ minWidth: 0 }}><b style={{ fontSize: 14 }}>{prov.businessName}</b><div><Stars value={prov.ratingAvg} /> <span className="muted small">({prov.reviewCount || 0})</span></div></div>
                      <div className="est">Estimate<b>NPR {Number(r.price || 0).toLocaleString('en-IN')}</b></div>
                    </div>
                  )}
                </div>
                <div className="card">
                  <div className="kv"><span>Deposit (30%)</span><b>{fmtNPR(r.depositAmount)} {r.depositPaid ? '· paid' : '· unpaid'}</b></div>
                  <div className="kv"><span>Remaining</span><b>{fmtNPR(r.finalAmount)} {r.finalPaid ? '· paid' : ''}</b></div>
                  <div style={{ marginTop: 10 }}><Timeline r={r} /></div>
                </div>
                {error && <div className="error-box" role="alert">{error}</div>}
                {r.status === 'pending' && !r.depositPaid && <Link className="btn" to={`/checkout/${r._id}?kind=deposit`}>Pay deposit {fmtNPR(r.depositAmount)}</Link>}
                {r.status === 'completed' && !r.finalPaid && <Link className="btn" to={`/checkout/${r._id}?kind=final`}>Pay remaining {fmtNPR(r.finalAmount)}</Link>}
                {r.billId && <Link className="btn btn-soft" to={`/bills/${r.billId}`}><Icon name="receipt" size={18} />View digital bill</Link>}
                {r.finalPaid && !r.reviewed && <div style={{ marginTop: 14 }}><ReviewForm id={r._id} onDone={() => state.reload(true)} /></div>}
                {r.reviewed && <div className="info-box">Thanks for reviewing this service.</div>}
                {r.status === 'pending' && (confirm
                  ? <div className="btn-row"><button className="btn btn-soft" onClick={() => setConfirm(false)} disabled={busy}>Keep request</button><button className="btn btn-danger" onClick={cancel} disabled={busy}>{busy ? 'Cancelling…' : 'Yes, cancel'}</button></div>
                  : <button className="btn btn-soft" onClick={() => setConfirm(true)}>Cancel request</button>)}
                {confirm && <p className="muted small center" style={{ marginTop: 8 }}>Any deposit you paid will be refunded.</p>}
              </>
            );
          }}
        </Async>
      </div>
    </>
  );
}
