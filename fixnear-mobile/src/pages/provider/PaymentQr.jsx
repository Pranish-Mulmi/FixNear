import { useRef, useState } from 'react';
import { api } from '../../api.js';
import { useAsync } from '../../hooks.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import Header from '../../components/Header.jsx';
import Icon from '../../components/icons.jsx';
import PaymentQrCard from '../../components/PaymentQrCard.jsx';
import { Async } from '../../components/ui.jsx';
import { WALLET_LABEL } from '../../utils.js';

const MAX_CHARS = 600 * 1024 * 1.37; // ~600 KB of image once base64 encoded

// Reads a png/jpeg file as a data URL, downscaling when it would exceed the API limit.
async function toDataUrl(file) {
  if (!/^image\/(png|jpeg)$/.test(file.type)) throw new Error('Please choose a PNG or JPG image.');
  const raw = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(new Error('Could not read the image.')); fr.readAsDataURL(file); });
  if (raw.length <= MAX_CHARS) return raw;
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not read the image.')); i.src = raw; });
  for (const [max, q] of [[1000, 0.9], [800, 0.85], [600, 0.8]]) {
    const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
    const out = c.toDataURL('image/jpeg', q); if (out.length <= MAX_CHARS) return out;
  }
  throw new Error('That image is too large. Choose a smaller one.');
}

export default function PaymentQr() {
  const { user } = useAuth();
  const state = useAsync(() => api('/providers/me/payment-qr'), []);
  return (
    <>
      <Header back to="/provider/profile" title="Payment QR" profilePath="/provider/profile" />
      <div className="screen no-tabbar"><Async state={state}>{(d) => <Editor saved={d.paymentQr} defaultName={user.name} />}</Async></div>
    </>
  );
}

function Editor({ saved, defaultName }) {
  const input = useRef(null);
  const [wallet, setWallet] = useState(saved?.wallet || 'khalti');
  const [image, setImage] = useState(saved?.image || '');
  const [name, setName] = useState(saved?.accountName || defaultName || '');
  const [dirty, setDirty] = useState(false);
  const [exists, setExists] = useState(!!saved);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  async function pick(e) {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    try { setImage(await toDataUrl(file)); setDirty(true); setMsg(null); } catch (err) { setMsg({ ok: false, text: err.message }); }
  }
  async function save() {
    setBusy(true); setMsg(null);
    try { await api('/providers/me/payment-qr', { method: 'PUT', body: { wallet, accountName: name.trim(), image } }); setDirty(false); setExists(true); setMsg({ ok: true, text: 'Payment QR saved' }); }
    catch (e) { setMsg({ ok: false, text: e.message }); } finally { setBusy(false); }
  }
  async function remove() {
    setBusy(true); setMsg(null);
    try { if (exists) await api('/providers/me/payment-qr', { method: 'DELETE' }); setImage(''); setExists(false); setDirty(false); }
    catch (e) { setMsg({ ok: false, text: e.message }); } finally { setBusy(false); }
  }
  const pickWallet = (w) => { setWallet(w); if (image) setDirty(true); setMsg(null); };

  return (
    <>
      {!image && <p className="muted" style={{ fontSize: 14, margin: '4px 0 16px' }}>Upload the QR code from your wallet app. Customers will scan it to pay you.</p>}
      <div className="chips" role="radiogroup" aria-label="Wallet" style={{ marginBottom: 18 }}>
        {Object.entries(WALLET_LABEL).map(([k, l]) => <button key={k} role="radio" aria-checked={wallet === k} className={`chip${wallet === k ? ' on' : ''}`} onClick={() => pickWallet(k)}>{l === 'Google Pay' ? 'Google Pay' : l}</button>)}
      </div>
      <input ref={input} type="file" accept="image/png,image/jpeg" hidden onChange={pick} data-testid="qr-file" />
      {!image ? (
        <button className="drop" onClick={() => input.current.click()}>
          <span className="ic-chip"><Icon name="qr" size={26} /></span><b>Tap to upload your QR image</b><small>PNG or JPG, clear and not cropped</small>
        </button>
      ) : (
        <>
          <PaymentQrCard qr={{ wallet, image }}>
            <div className="tiny">Account Name</div>
            <input className="qr-name" aria-label="Account name" value={name} onChange={(e) => { setName(e.target.value); setDirty(true); }} />
          </PaymentQrCard>
          <button className="btn btn-line" style={{ marginTop: 14 }} onClick={() => input.current.click()}><Icon name="file" size={17} />Replace image</button>
          <button className="btn btn-ghost" style={{ color: 'var(--red)', marginTop: 4, minHeight: 40 }} disabled={busy} onClick={remove}>Remove</button>
        </>
      )}
      {msg && !msg.ok && <div className="error-box" role="alert">{msg.text}</div>}
      <button className="btn" style={{ marginTop: 12 }} disabled={!image || !dirty || busy || name.trim().length < 2} onClick={save}>{busy ? 'Saving…' : 'Save QR'}</button>
      {msg?.ok && <div className="saved" role="status"><Icon name="checkc" size={20} />{msg.text}</div>}
    </>
  );
}
