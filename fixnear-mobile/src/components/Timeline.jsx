import { fmtDateTime, fmtNPR } from '../utils.js';

export default function Timeline({ r }) {
  const steps = [
    { label: 'Request sent', done: true, sub: fmtDateTime(r.createdAt) },
    { label: 'Deposit paid', done: r.depositPaid, sub: r.depositPaid ? fmtNPR(r.depositAmount) : 'Awaiting payment' },
  ];
  if (r.status === 'declined') steps.push({ label: 'Declined by provider', bad: true });
  else if (r.status === 'cancelled') steps.push({ label: 'Cancelled (deposit refunded)', bad: true });
  else steps.push(
    { label: 'Accepted by provider', done: ['accepted', 'completed'].includes(r.status) },
    { label: 'Service completed', done: r.status === 'completed' },
    { label: 'Final payment', done: r.finalPaid, sub: r.finalPaid ? fmtNPR(r.finalAmount) : r.status === 'completed' ? `${fmtNPR(r.finalAmount)} due` : '' },
  );
  return <ul className="timeline">{steps.map((s, i) => <li key={i} className={s.bad ? 'bad' : s.done ? 'done' : ''}><span className="dot" />{s.label}{s.sub && <small>{s.sub}</small>}</li>)}</ul>;
}
