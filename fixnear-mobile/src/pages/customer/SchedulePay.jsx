import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { useAsync } from '../../hooks.js';
import { useDraft } from '../../components/BookingDraft.jsx';
import Header from '../../components/Header.jsx';
import Icon from '../../components/icons.jsx';
import { Async, Stepper } from '../../components/ui.jsx';
import { DEPOSIT_RATE, WALLET_LABEL, depositOf, fmtDay, fmtNPR, isoDay } from '../../utils.js';

const WINDOWS = Array.from({ length: 21 }, (_, i) => { const m = 8 * 60 + i * 30; const f = (x) => `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; return `${f(m)} - ${f(m + 60)}`; });
const DAYS = Array.from({ length: 14 }, (_, i) => new Date(Date.now() + i * 864e5));
const VISIT_HOURS = 2; // estimate = 2 hour visit at the provider's hourly rate

export default function SchedulePay() {
  const { providerId } = useParams();
  const state = useAsync(async () => {
    const [p, cfg] = await Promise.all([api(`/providers/${providerId}`), api('/payments/config').catch(() => null)]);
    return { p, cfg };
  }, [providerId]);
  return (
    <>
      <Header back to={`/choose/${state.data?.p?.category || 'plumbing'}`} title="Schedule & Pay" />
      <div className="screen no-tabbar"><Async state={state}>{({ p, cfg }) => <Form p={p} cfg={cfg} />}</Async></div>
    </>
  );
}

function Form({ p, cfg }) {
  const nav = useNavigate();
  const { draft, setDraft } = useDraft();
  const gateways = cfg?.gateways?.length ? cfg.gateways : Object.entries(WALLET_LABEL).map(([key, label]) => ({ key, label }));
  const [f, setF] = useState({ date: isoDay(DAYS[1]), time: '15:30 - 16:30', address: '', description: draft.description || '', gw: gateways[0].key });
  const [photo, setPhoto] = useState({ url: '', busy: false, note: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const price = (Number(p.priceHr) > 0 ? Number(p.priceHr) : 500) * VISIT_HOURS;
  const gwLabel = gateways.find((g) => g.key === f.gw)?.label || WALLET_LABEL[f.gw];

  async function upload(e) {
    const file = e.target.files?.[0]; if (!file) return;
    setPhoto({ url: '', busy: true, note: '' });
    try {
      const a = await api('/uploads/auth'); const fd = new FormData();
      fd.append('file', file); fd.append('fileName', file.name); fd.append('publicKey', a.publicKey); fd.append('signature', a.signature); fd.append('expire', a.expire); fd.append('token', a.token);
      const r = await fetch('https://upload.imagekit.io/api/v1/files/upload', { method: 'POST', body: fd }); const j = await r.json();
      if (!r.ok || !j.url) throw new Error(j.message || 'Upload failed');
      setPhoto({ url: j.url, busy: false, note: '' });
    } catch (err) { setPhoto({ url: '', busy: false, note: err.status === 503 ? 'Photo uploads are not available right now. You can continue without one.' : `Could not upload the photo (${err.message}).` }); }
  }

  async function pay() {
    setError('');
    if (f.address.trim().length < 3) return setError('Enter the service address.');
    if (f.description.trim().length < 3) return setError('Describe the problem so the provider knows what to expect.');
    setBusy(true);
    try {
      let id = draft.requestId && draft.requestProviderId === p._id ? draft.requestId : '';
      if (!id) {
        const body = { providerId: p._id, category: p.category, description: f.description.trim(), scheduledDate: f.date, scheduledTime: f.time, address: f.address.trim(), price };
        if (photo.url) body.photoUrl = photo.url;
        if (draft.aiCategory) Object.assign(body, { aiCategory: draft.aiCategory, aiIssue: draft.aiIssue, aiUrgency: draft.aiUrgency });
        id = (await api('/requests', { method: 'POST', body }))._id;
        setDraft({ requestId: id, requestProviderId: p._id });
      }
      nav(`/checkout/${id}?kind=deposit&gateway=${f.gw}`);
    } catch (e) { setError(e.message); setBusy(false); }
  }

  return (
    <>
      <Stepper n={4} />
      <h1 className="big-title" style={{ fontSize: 24, margin: '2px 0 4px' }}>Schedule & Pay</h1>
      <p className="muted small" style={{ marginBottom: 16 }}>Finalize your booking slot and secure deposit with {p.businessName}</p>
      <div className="sch-card">
        <label className="field-label" htmlFor="d">Service Date</label>
        <div className="field-icon"><Icon name="cal" size={18} /><select id="d" className="field" value={f.date} onChange={set('date')}>{DAYS.map((d) => <option key={isoDay(d)} value={isoDay(d)}>{fmtDay(d, true) === fmtDay(d) ? `${d.toLocaleDateString('en-GB', { weekday: 'short' })}, ${fmtDay(d)}` : fmtDay(d, true)}</option>)}</select><Icon name="down" size={16} /></div>
        <label className="field-label" htmlFor="t">Preferred Window</label>
        <div className="field-icon"><Icon name="clock" size={18} /><select id="t" className="field" value={f.time} onChange={set('time')}>{WINDOWS.map((w) => <option key={w}>{w}</option>)}</select><Icon name="down" size={16} /></div>
      </div>
      <div className="sch-card">
        <label className="field-label" htmlFor="a">Service Address</label>
        <div className="field-icon"><Icon name="pin" size={18} /><input id="a" className="field" placeholder="e.g. Baluwatar Ward 4, House #42" value={f.address} onChange={set('address')} /></div>
        {!draft.description && <><label className="field-label" htmlFor="ds">Problem description</label><textarea id="ds" className="field" placeholder="What needs fixing?" value={f.description} onChange={set('description')} /></>}
        <div className="field-label">Photo (optional)</div>
        <label className="file-pick"><Icon name="upload" size={16} />{photo.busy ? 'Uploading…' : photo.url ? 'Replace photo' : 'Add a photo'}<input type="file" accept="image/*" onChange={upload} disabled={photo.busy} /></label>
        {photo.url && <img className="photo-prev" src={photo.url} alt="Attached" />}
        {photo.note && <div className="info-box">{photo.note}</div>}
      </div>
      <div className="sch-card">
        <div className="chips" role="radiogroup" aria-label="Wallet" style={{ marginBottom: 16 }}>{gateways.map((g) => <button key={g.key} type="button" role="radio" aria-checked={f.gw === g.key} className={`chip${f.gw === g.key ? ' on' : ''}`} onClick={() => setF((s) => ({ ...s, gw: g.key }))}>{g.label}</button>)}</div>
        <div className="muted small" style={{ marginBottom: 10 }}>Estimated total ({VISIT_HOURS} hr visit): {fmtNPR(price)}</div>
        <div className="deposit"><span>Deposit due now ({Math.round(DEPOSIT_RATE * 100)}%)</span><b>NPR {depositOf(price).toLocaleString('en-IN')}</b></div>
        <div className="deposit-note">Remaining 70% paid after service completion.</div>
      </div>
      {error && <div className="error-box" role="alert">{error}</div>}
      <button className="btn" disabled={busy} onClick={pay}>{busy ? 'Creating booking…' : `Pay with ${gwLabel}`}{!busy && <Icon name="arrow" size={16} />}</button>
    </>
  );
}
