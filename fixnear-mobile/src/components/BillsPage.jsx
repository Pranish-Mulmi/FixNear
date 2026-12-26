import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAsync } from '../hooks.js';
import Header from './Header.jsx';
import Icon, { CAT_ICON } from './icons.jsx';
import { Async, Empty, PageTitle } from './ui.jsx';
import { categoryLabel, fmtDate, fmtNPR } from '../utils.js';

export default function BillsPage({ base, role = 'customer', backTo, profilePath }) {
  const state = useAsync(() => api('/bills/mine'), []);
  return (
    <>
      <Header back to={backTo} title="Bills" profilePath={profilePath} />
      <div className="screen no-tabbar">
        <PageTitle>Bills & receipts</PageTitle>
        <Async state={state} empty={(d) => (!d || !d.length) && <Empty icon="receipt">No bills yet. A bill is issued once a job is completed and fully paid.</Empty>}>
          {(bills) => (
            <div className="card list">
              {bills.map((b) => (
                <Link key={b._id} to={`${base}/${b._id}`} className="row">
                  <span className="ic-chip"><Icon name={CAT_ICON[b.category]} size={18} /></span>
                  <span className="row-main"><b>{b.billNo}</b><small>{role === 'provider' ? b.customer?.name : b.provider?.businessName} · {categoryLabel(b.category)} · {fmtDate(b.issuedAt)}</small></span>
                  <b className="amt">{fmtNPR(b.subtotal)}</b><Icon name="chev" size={16} className="chev" />
                </Link>
              ))}
            </div>
          )}
        </Async>
      </div>
    </>
  );
}
