import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { useAsync } from '../../hooks.js';
import Header from '../../components/Header.jsx';
import Icon from '../../components/icons.jsx';
import PaymentQrCard from '../../components/PaymentQrCard.jsx';
import { Async, Loading } from '../../components/ui.jsx';
import { WALLET_LABEL, fmtNPR } from '../../utils.js';

export function submitForm({ url, fields }) {
  const form = document.createElement('form');
  form.method = 'POST'; form.action = url; form.style.display = 'none';
  Object.entries(fields || {}).forEach(([k, v]) => { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; form.appendChild(i); });
  document.body.appendChild(form); form.submit();
}

// Scan to pay: deposit (after booking) or final remainder. ?kind=deposit|final&gateway=khalti
export default function ScanToPay() {
  const { requestId } = useParams();
  const [sp, setSp] = useSearchParams();
  const kind = sp.get('kind') === 'final' ? 'final' : 'deposit';
  const gateway = sp.get('gateway') || '';
  const state = useAsync(async () => {
    const [req, cfg] = await Promise.all([api(`/requests/${requestId}`), api('/payments/config')]);
    return { req, cfg };
  }, [requestId]);
  const back = kind === 'final' ? `/requests/${requestId}` : '/home';
  return (
    <>
      <Header back to={back} title={gateway ? 'Scan to pay' : 'Pay'} />
      <div className="screen no-tabbar">
        <Async state={state}>
          {({ req, cfg }) => gateway
            ? <Scan key={gateway} req={req} cfg={cfg} kind={kind} gateway={gateway} requestId={requestId} onOther={() => setSp({ kind }, { replace: true })} />
            : <Choose req={req} cfg={cfg} kind={kind} onPick={(g) => setSp({ kind, gateway: g }, { replace: true })} />}
        </Async>
      </div>
    </>
  );
}

function Choose({ req, cfg, kind, onPick }) {
  const [gw, setGw] = useState(cfg.gateways[0]?.key || '');
  const amount = kind === 'final' ? req.finalAmount : req.depositAmount;
  return (
    <div className="sch-card">
      <div className="muted small">{kind === 'final' ? 'Remaining balance' : 'Deposit due now (30%)'}</div>
      <div className="amount-mono">{fmtNPR(amount)}</div>
      <div className="eyebrow" style={{ margin: '16px 0 10px' }}>Pay with</div>
      <div className="chips">{cfg.gateways.map((g) => <button key={g.key} className={`chip${gw === g.key ? ' on' : ''}`} onClick={() => setGw(g.key)}>{g.label}</button>)}</div>
      <button className="btn" disabled={!gw} onClick={() => onPick(gw)}>Pay with {WALLET_LABEL[gw] || gw}<Icon name="arrow" size={16} /></button>
    </div>
  );
}

function Scan({ req, cfg, kind, gateway, requestId, onOther }) {
  const nav = useNavigate();
  const [pay, setPay] = useState(null);   // initiate result
  const [qr, setQr] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const started = useRef(false);
  const already = kind === 'final' ? req.finalPaid : req.depositPaid;

  useEffect(() => {
    if (started.current || already) return; started.current = true;
    (async () => {
      try {
        const r = await api('/payments/initiate', { method: 'POST', body: { requestId, kind, gateway } });
        if (r.redirect?.method === 'GET') { window.location.assign(r.redirect.url); return; }
        if (r.redirect?.method === 'POST') { submitForm(r.redirect); return; }
        let q = null;
        try { q = await api(`/requests/${requestId}/payment-qr`); } catch { q = null; }
        setQr(q); setPay(r);
      } catch (e) { setError(e.message); }
    })();
  }, [already, requestId, kind, gateway]);

  async function paid() {
    setBusy(true); setError('');
    try { await api(`/payments/${pay.paymentId}/simulate`, { method: 'POST' }); nav(`/success/${requestId}?kind=${kind}`, { replace: true }); }
    catch (e) { setError(e.message); setBusy(false); }
  }

  if (already) return <div className="info-box">This payment has already been made. <Link className="link" to={`/requests/${requestId}`}>Back to request</Link></div>;
  if (error && !pay) return <><div className="error-box" role="alert">{error}</div><button className="btn btn-soft" onClick={onOther}>Choose another method</button></>;
  if (!pay) return <Loading text="Starting payment…" />;
  const simulated = pay.mode === 'simulated';
  const label = WALLET_LABEL[qr?.wallet] || WALLET_LABEL[gateway] || cfg.gateways.find((g) => g.key === gateway)?.label || gateway;
  return (
    <>
      <PaymentQrCard qr={qr ? { ...qr, wallet: qr.wallet || gateway } : { wallet: gateway }}>
        {!qr && <div className="muted small" style={{ marginTop: 4 }}>Ask the provider for their {label} details.</div>}
        <div className="amount-mono">{fmtNPR(pay.amount)}</div>
        {simulated && <span className="demo-badge">Demo mode</span>}
        <ol className="steps">
          <li><b>1</b>Open your {label} wallet</li>
          <li><b>2</b>Scan this QR code</li>
          <li><b>3</b>Confirm the amount {fmtNPR(pay.amount)} and pay</li>
        </ol>
      </PaymentQrCard>
      {error && <div className="error-box" role="alert">{error}</div>}
      <button className="btn" disabled={busy} onClick={paid}>{busy ? 'Confirming…' : 'I have paid'}</button>
      <button className="btn btn-soft" disabled={busy} onClick={onOther}>Choose another method</button>
    </>
  );
}
