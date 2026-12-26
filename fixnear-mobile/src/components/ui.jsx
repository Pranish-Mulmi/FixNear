import { STATUS } from '../utils.js';
import Icon from './icons.jsx';

export function Loading({ text = 'Loading…' }) { return <div className="loading"><div className="fn-spinner" />{text}</div>; }
export function ErrorBox({ message, onRetry }) {
  return <div className="error-box" role="alert">{message}{onRetry && <div style={{ marginTop: 6 }}><button className="link" onClick={() => onRetry()}>Try again</button></div>}</div>;
}
export function Empty({ icon = 'toolbox', children }) { return <div className="empty"><span className="empty-ic"><Icon name={icon} size={24} /></span>{children}</div>; }
export function Async({ state, children, empty }) {
  if (state.loading && !state.data) return <Loading />;
  if (state.error && !state.data) return <ErrorBox message={state.error} onRetry={state.reload} />;
  if (empty && empty(state.data)) return empty(state.data);
  return children(state.data);
}
export function StatusPill({ status }) { const s = STATUS[status] || { label: status, cls: 'pill-gray' }; return <span className={`pill ${s.cls}`}>{s.label}</span>; }
export function UrgencyPill({ urgency, provider }) {
  const high = urgency === 'High';
  const label = high ? (provider ? 'High priority' : 'High urgency') : urgency === 'Low' ? 'Low urgency' : 'Standard urgency';
  return <span className={`pill pill-dot ${high ? 'pill-red' : 'pill-amber'}`}><i />{label}</span>;
}
export function Stars({ value = 0 }) { return <span className="stars"><Icon name="star" size={13} fill="currentColor" />{Number(value || 0).toFixed(1)}</span>; }
export function PageTitle({ children, sub, right }) {
  return <div className="page-title"><div><h1>{children}</h1>{sub && <p>{sub}</p>}</div>{right}</div>;
}
export function Stepper({ n }) {
  return <div className="step-head"><span>STEP {n} OF 4</span><span className="step-dots">{[1, 2, 3, 4].map((i) => <i key={i} className={i === n ? 'on' : ''} />)}</span></div>;
}
