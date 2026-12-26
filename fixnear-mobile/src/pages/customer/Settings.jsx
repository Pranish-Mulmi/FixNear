import { api } from '../../api.js';
import { useAsync } from '../../hooks.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import Header from '../../components/Header.jsx';
import Icon from '../../components/icons.jsx';
import { Async, PageTitle } from '../../components/ui.jsx';
import { WALLET_LABEL } from '../../utils.js';

export function PaymentMethods() {
  const state = useAsync(() => api('/payments/config'), []);
  return (
    <>
      <Header back to="/profile" title="Payment methods" />
      <div className="screen no-tabbar">
        <PageTitle sub="Choose a wallet each time you pay. FixNear never stores card or wallet credentials.">Payment methods</PageTitle>
        <Async state={state}>{(cfg) => (
          <div className="card list">{cfg.gateways.map((g) => (
            <div key={g.key} className="row"><span className="ic-chip round"><Icon name="wallet" size={18} /></span><span className="row-main"><b>{g.label || WALLET_LABEL[g.key]}</b><small>{g.mode === 'live' ? 'Secure redirect' : 'Scan the provider QR (demo mode)'}</small></span></div>
          ))}</div>
        )}</Async>
      </div>
    </>
  );
}

export function Security() {
  const { user, logout } = useAuth();
  return (
    <>
      <Header back to="/profile" title="Security & Login" />
      <div className="screen no-tabbar">
        <PageTitle>Security & Login</PageTitle>
        <div className="card">
          <div className="kv"><span>Signed in as</span><b>{user.email}</b></div>
          <div className="kv"><span>Account type</span><b style={{ textTransform: 'capitalize' }}>{user.role}</b></div>
          <p className="muted small" style={{ marginTop: 10 }}>Your session is stored only on this device and ends when you log out.</p>
        </div>
        <button className="btn btn-soft" onClick={logout}><Icon name="logout" size={18} />Log out of this device</button>
      </div>
    </>
  );
}
