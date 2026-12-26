import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { useAsync } from '../../hooks.js';
import Header from '../../components/Header.jsx';
import Icon, { CAT_ICON } from '../../components/icons.jsx';
import { Async, Empty, StatusPill } from '../../components/ui.jsx';
import { categoryLabel, fmtDay, refObj, ticketId } from '../../utils.js';

const TABS = [['all', 'All'], ['pending', 'New'], ['accepted', 'In progress'], ['completed', 'Completed'], ['other', 'Closed']];
const match = (r, t) => t === 'all' || (t === 'other' ? ['declined', 'cancelled'].includes(r.status) : r.status === t);

export default function Requests() {
  const state = useAsync(() => api('/requests/incoming'), []);
  const [tab, setTab] = useState('all');
  return (
    <>
      <Header profilePath="/provider/profile" />
      <div className="screen">
        <div className="page-title"><h1>Requests</h1></div>
        <div className="chips-scroll">{TABS.map(([k, l]) => <button key={k} className={`chip${tab === k ? ' on' : ''}`} onClick={() => setTab(k)}>{l}</button>)}</div>
        <Async state={state} empty={(d) => !d?.filter((r) => match(r, tab)).length && <Empty icon="requests">Nothing here.</Empty>}>
          {(list) => (
            <div className="card list">
              {list.filter((r) => match(r, tab)).map((r) => (
                <Link key={r._id} to={`/provider/requests/${r._id}`} className="row">
                  <span className="ic-chip"><Icon name={CAT_ICON[r.category]} size={18} /></span>
                  <span className="row-main"><b>{refObj(r.customerId)?.name || 'Customer'}</b><small>{r.aiIssue || categoryLabel(r.category)} · {fmtDay(r.scheduledDate)} · <span className="mono">{ticketId(r)}</span></small></span>
                  <StatusPill status={r.status} /><Icon name="chev" size={16} className="chev" />
                </Link>
              ))}
            </div>
          )}
        </Async>
      </div>
    </>
  );
}
