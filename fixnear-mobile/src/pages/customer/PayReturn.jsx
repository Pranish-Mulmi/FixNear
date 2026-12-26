import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import Header from '../../components/Header.jsx';
import { Loading } from '../../components/ui.jsx';

// Return page for real gateways (Khalti / eSewa): verifies the payment, then shows the success screen.
export default function PayReturn() {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const [state, setState] = useState({ loading: true });
  const ran = useRef(false);
  const rawPid = sp.get('paymentId') || '';
  const [paymentId, embedded] = rawPid.split('?data=');
  const dataParam = sp.get('data') || embedded || null;

  async function verify() {
    setState({ loading: true });
    const body = {};
    if (sp.get('pidx')) body.pidx = sp.get('pidx');
    if (dataParam) body.data = dataParam;
    try {
      const res = await api(`/payments/${paymentId}/verify`, { method: 'POST', body });
      nav(`/success/${res.request?._id || res.payment?.requestId}?kind=${res.payment?.kind || 'deposit'}`, { replace: true });
    } catch (e) { setState({ loading: false, error: e.message }); }
  }
  useEffect(() => {
    if (ran.current) return; ran.current = true;
    if (!paymentId) setState({ loading: false, error: 'Missing payment reference in the return link.' }); else verify();
    // eslint-disable-next-line
  }, []);
  return (
    <>
      <Header title="Payment" />
      <div className="screen no-tabbar">
        {state.loading && <Loading text="Verifying your payment…" />}
        {state.error && <div className="center" style={{ paddingTop: 30 }}><h2>Payment not confirmed</h2><div className="error-box" role="alert">{state.error}</div>{paymentId && <button className="btn" onClick={verify}>Check again</button>}<Link className="btn btn-soft" to="/requests">My requests</Link></div>}
      </div>
    </>
  );
}
