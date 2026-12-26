import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { useAsync } from '../../hooks.js';
import Header from '../../components/Header.jsx';
import Icon from '../../components/icons.jsx';
import { Async } from '../../components/ui.jsx';
import { ticketId } from '../../utils.js';

export default function BookingSuccess() {
  const { requestId } = useParams();
  const final = useSearchParams()[0].get('kind') === 'final';
  const state = useAsync(() => api(`/requests/${requestId}`), [requestId]);
  return (
    <>
      <Header back to="/home" title={final ? 'Payment' : 'Booking Success'} />
      <div className="screen no-tabbar" style={{ display: 'flex', flexDirection: 'column' }}>
        <Async state={state}>
          {(r) => (
            <div className="success">
              <div className="ring"><i><b><Icon name="check" size={22} /></b></i></div>
              <h1>{final ? 'Payment received' : 'Request sent'}</h1>
              <p>{final ? 'Thank you. Your digital bill has been issued.' : "We've notified your technician. Your ticket is confirmed."}</p>
              <span className="ticket"><Icon name="ticket" size={16} />Ticket {ticketId(r)}</span>
              <div className="bottom">
                {final && r.billId && <Link className="btn btn-soft" to={`/bills/${r.billId}`}>View bill</Link>}
                <Link className="btn btn-soft" to={final ? `/requests/${requestId}` : '/requests'}>{final ? 'Rate this service' : 'View my requests'}</Link>
                <Link className="btn" to="/home">Back to dashboard</Link>
              </div>
            </div>
          )}
        </Async>
      </div>
    </>
  );
}
