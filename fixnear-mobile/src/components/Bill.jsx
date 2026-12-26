import { fmtDateTime, fmtDate, fmtNPR, categoryLabel } from '../utils.js';
import Logo from './Logo.jsx';
import Icon from './icons.jsx';

// Digital bill for both parties; `viewer==='provider'` also shows commission and net.
export default function Bill({ bill, viewer = 'customer' }) {
  return (
    <>
      <article className="card bill" id="bill">
        <div className="row-between"><Logo size={24} /><div className="bill-no mono">{bill.billNo}<small>Issued {fmtDateTime(bill.issuedAt)}</small></div></div>
        <div className="bill-grid">
          <div><div className="tiny">Billed to</div><b>{bill.customer?.name}</b><br />{bill.customer?.email}</div>
          <div><div className="tiny">Service provider</div><b>{bill.provider?.businessName}</b><br />{bill.provider?.phone}</div>
          <div><div className="tiny">Service</div>{categoryLabel(bill.category)}</div>
          <div><div className="tiny">Service date</div>{fmtDate(bill.serviceDate)}</div>
        </div>
        {bill.address && <div className="bill-addr"><div className="tiny">Address</div>{bill.address}</div>}
        <table className="bill-table"><thead><tr><th>Item</th><th>Amount</th></tr></thead>
          <tbody>{(bill.lineItems || []).map((li, i) => <tr key={i}><td>{li.label}</td><td>{fmtNPR(li.amount)}</td></tr>)}</tbody></table>
        <div className="kv total"><span>Subtotal</span><b>{fmtNPR(bill.subtotal)}</b></div>
        <div className="kv"><span>Deposit paid</span><b>{fmtNPR(bill.depositPaid)}</b></div>
        <div className="kv"><span>Final payment</span><b>{fmtNPR(bill.finalPaid)}</b></div>
        {viewer === 'provider' && <>
          <div className="kv"><span>Platform commission (5%)</span><b>− {fmtNPR(bill.commission)}</b></div>
          <div className="kv total"><span>Your net earnings</span><b className="green">{fmtNPR(bill.providerNet)}</b></div>
        </>}
        <div className="row-between" style={{ marginTop: 12 }}><span className="muted small">Paid via {(bill.gateways || []).join(', ') || '—'}</span><span className="paid-stamp">PAID</span></div>
      </article>
      <button className="btn btn-soft no-print" onClick={() => window.print()}><Icon name="file" size={18} />Print bill</button>
    </>
  );
}
