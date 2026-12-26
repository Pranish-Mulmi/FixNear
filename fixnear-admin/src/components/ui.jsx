import { useCallback, useRef, useState } from 'react';

const ICONS = {
  overview: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="4" rx="1.5" /><rect x="14" y="10" width="7" height="11" rx="1.5" /><rect x="3" y="13" width="7" height="8" rx="1.5" /></>,
  requests: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V3h6v1M9 10h6M9 14h6" /></>,
  providers: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M17 11l2 2 3.5-4" /></>,
  commission: <><path d="M19 5L5 19" /><circle cx="7" cy="7" r="2.2" /><circle cx="17" cy="17" r="2.2" /></>,
  payments: <><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 12h.01M18 12h.01" /></>,
  profile: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="10" r="3" /><path d="M6.5 18.5c1.2-2.2 3.2-3 5.5-3s4.3.8 5.5 3" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4-4" /></>,
  pin: <><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0113 0c0 5-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.2" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  bag: <><rect x="3" y="8" width="18" height="12" rx="2" /><path d="M8.5 8V6a2 2 0 012-2h3a2 2 0 012 2v2M3 13h18" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
};
export function Icon({ name, size = 16 }) {
  return <svg className="ic" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[name]}</svg>;
}

export function Loading({ text = 'Loading…' }) { return <div className="state"><div className="fn-spinner" />{text}</div>; }
export function ErrorBox({ message, onRetry }) {
  return <div className="error-box" role="alert">{message}{onRetry && <> <button className="link" onClick={() => onRetry()}>Try again</button></>}</div>;
}
export function Async({ state, children }) {
  if (state.loading && !state.data) return <Loading />;
  if (state.error && !state.data) return <ErrorBox message={state.error} onRetry={state.reload} />;
  return state.data ? children(state.data) : null;
}
export function Pill({ tone = 'gray', children }) { return <span className={`pill pill-${tone}`}>{children}</span>; }

export function PageHead({ title, sub, children }) {
  return <div className="page-head"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children}</div>;
}
export function Filters({ options, value, onChange, search, onSearch, placeholder }) {
  return (
    <div className="filters">
      <div className="pills">{options.map(([k, l]) => <button key={k} className={`chip${value === k ? ' on' : ''}`} onClick={() => onChange(k)}>{l}</button>)}</div>
      <SearchBox value={search} onChange={onSearch} placeholder={placeholder} />
    </div>
  );
}
export function SearchBox({ value, onChange, placeholder }) {
  return <label className="search"><Icon name="search" size={14} /><input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} /></label>;
}
export function Stat({ label, value, tone }) {
  return <div className="stat"><div className="stat-label">{label}</div><div className={`stat-value${tone ? ` ${tone}` : ''}`}>{value}</div></div>;
}

export function useToast() {
  const [msg, setMsg] = useState('');
  const t = useRef();
  const show = useCallback((m) => { setMsg(m); clearTimeout(t.current); t.current = setTimeout(() => setMsg(''), 2800); }, []);
  return [msg ? <div className="toast" role="status">{msg}</div> : null, show];
}

// Grouped vertical bars in plain CSS. series: [{key,color,label}]; scale 'each' normalises every series separately.
export function BarChart({ data, labelKey, series, fmt = String, scale = 'shared', grid = false }) {
  const max = (k) => Math.max(1, ...(scale === 'each' ? data.map((d) => d[k]) : series.flatMap((s) => data.map((d) => d[s.key])))) * 1.08;
  return (
    <div className={`bars${grid ? ' grid' : ''}`}>
      {data.map((d) => (
        <div className="bars-col" key={d[labelKey]}>
          <div className="bars-plot">
            {series.map((s) => <span key={s.key} className="bar" style={{ height: `${(d[s.key] / max(s.key)) * 100}%`, background: s.color }} title={`${s.label}: ${fmt(d[s.key])}`} />)}
          </div>
          <div className="bars-label">{d[labelKey]}</div>
        </div>
      ))}
    </div>
  );
}
export function Legend({ items }) {
  return <div className="legend">{items.map(([c, l]) => <span key={l}><i style={{ background: c }} />{l}</span>)}</div>;
}

const REQ = { pending: ['Pending', 'amber'], accepted: ['In Progress', 'blue'], completed: ['Completed', 'gray'], declined: ['Declined', 'gray'], cancelled: ['Cancelled', 'gray'] };
const REQ_OVERVIEW = { ...REQ, pending: ['Pending', 'gray'], accepted: ['In Progress', 'amber'], completed: ['Completed', 'blue'] };
export function ReqPill({ status, overview }) {
  const [l, t] = (overview ? REQ_OVERVIEW : REQ)[status] || [status, 'gray'];
  return <Pill tone={t}>{l}</Pill>;
}
