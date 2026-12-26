import Icon from './icons.jsx';
import { WALLET_LABEL } from '../utils.js';

// Shows a provider's payment QR (image, wallet chip, account name). `children` renders under the account name.
export default function PaymentQrCard({ qr, children, placeholder = 'Provider has not added a QR yet' }) {
  return (
    <div className="qr-card">
      <span className="chip-soft"><Icon name="wallet" size={14} />{WALLET_LABEL[qr?.wallet] || 'Wallet'}</span>
      <div className="qr-frame">
        {qr?.image ? <img src={qr.image} alt="Payment QR" /> : <div className="qr-ph"><Icon name="qr" size={54} /><span>{placeholder}</span></div>}
      </div>
      {qr?.accountName && <><div className="tiny">Account name</div><div className="qr-acc">{qr.accountName}</div></>}
      {children}
    </div>
  );
}
