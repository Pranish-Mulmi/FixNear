import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { useAsync } from '../../hooks.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import Header from '../../components/Header.jsx';
import { Async, PageTitle } from '../../components/ui.jsx';
import { categoryLabel } from '../../utils.js';

function Form({ p, setP }) {
  const [f, setF] = useState({ businessName: '', bio: '', priceHr: '', priceLabel: '', phone: '' });
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => setF({ businessName: p.businessName || '', bio: p.bio || '', priceHr: p.priceHr ?? '', priceLabel: p.priceLabel || '', phone: p.phone || '' }), [p]);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  async function save(e) {
    e.preventDefault(); setMsg(null); setBusy(true);
    try {
      const body = { businessName: f.businessName.trim(), bio: f.bio, priceLabel: f.priceLabel, phone: f.phone.trim() };
      if (f.priceHr !== '') body.priceHr = Number(f.priceHr);
      const upd = await api(`/providers/${p._id}`, { method: 'PUT', body });
      setP((old) => ({ ...old, ...upd })); setMsg({ ok: true, text: 'Profile saved.' });
    } catch (err) { setMsg({ ok: false, text: err.message }); } finally { setBusy(false); }
  }
  return (
    <form className="card" onSubmit={save}>
      <label className="field-label" htmlFor="bn">Business name</label><input id="bn" className="field" value={f.businessName} onChange={set('businessName')} />
      <label className="field-label" htmlFor="bio">About your business</label><textarea id="bio" className="field" value={f.bio} onChange={set('bio')} />
      <label className="field-label" htmlFor="ph">Hourly rate (Rs.)</label><input id="ph" className="field" type="number" min="0" value={f.priceHr} onChange={set('priceHr')} />
      <label className="field-label" htmlFor="pl">Price label</label><input id="pl" className="field" placeholder="e.g. From Rs. 500" value={f.priceLabel} onChange={set('priceLabel')} />
      <label className="field-label" htmlFor="pn">Phone</label><input id="pn" className="field" type="tel" value={f.phone} onChange={set('phone')} />
      {msg && <div className={msg.ok ? 'info-box' : 'error-box'} role="alert">{msg.text}</div>}
      <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
    </form>
  );
}

export default function Business() {
  const { user } = useAuth();
  const state = useAsync(() => (user.providerId ? api(`/providers/${user.providerId}`) : Promise.reject(new Error('No provider profile is linked to this account.'))), [user.providerId]);
  return (
    <>
      <Header back to="/provider/profile" title="Business profile" profilePath="/provider/profile" />
      <div className="screen no-tabbar">
        <Async state={state}>{(p) => <><PageTitle sub={categoryLabel(p.category)}>Business profile</PageTitle><Form p={p} setP={state.setData} /></>}</Async>
      </div>
    </>
  );
}
