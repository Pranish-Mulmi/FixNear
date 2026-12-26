import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import { useDraft } from '../../components/BookingDraft.jsx';
import Header from '../../components/Header.jsx';
import Icon from '../../components/icons.jsx';
import { Loading, Stepper, UrgencyPill } from '../../components/ui.jsx';
import { CATEGORIES, categoryLabel } from '../../utils.js';

export default function Diagnosis() {
  const loc = useLocation();
  const nav = useNavigate();
  const { draft, setDraft } = useDraft();
  const desc = loc.state?.description || draft.description || '';
  const [res, setRes] = useState(null);
  const [cat, setCat] = useState('');
  const [loading, setLoading] = useState(!!desc);
  const [error, setError] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (started.current || !desc) return; started.current = true;
    api('/classify', { method: 'POST', body: { description: desc } })
      .then((r) => { setRes(r); setCat(r.category); })
      .catch((e) => setError(`${e.message} Pick a category yourself to continue.`))
      .finally(() => setLoading(false));
  }, [desc]);
  if (!desc) return <Navigate to="/new" replace />;

  const cont = () => { setDraft({ description: desc, category: cat, aiCategory: res?.category || cat, aiIssue: res?.issue || '', aiUrgency: res?.urgency || '', requestId: '' }); nav(`/choose/${cat}`); };
  return (
    <>
      <Header back to="/new" title="Diagnosis" />
      <div className="screen no-tabbar">
        <Stepper n={2} />
        {loading && <Loading text="Analysing your description…" />}
        {error && <div className="error-box" role="alert">{error}</div>}
        {res && !loading && (
          <div className="card diag">
            <div className="diag-top"><span>{categoryLabel(cat)}</span><UrgencyPill urgency={res.urgency} /></div>
            <div className="tiny">Identified issue</div>
            <h2>{res.issue}</h2>
            <div className="tiny" style={{ marginTop: 14 }}>{res.source === 'gemini' ? 'Diagnosed by Gemini AI' : 'Diagnosed by FixNear on-server model'}</div>
          </div>
        )}
        {!loading && (
          <>
            <label className="field-label" htmlFor="cat">{res ? 'Not right? Change the category' : 'Choose a category'}</label>
            <div className="field-icon"><select id="cat" className="field" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Select a category…</option>{CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select><Icon name="down" size={18} /></div>
            <button className="btn" disabled={!cat} onClick={cont} style={{ marginTop: 20 }}>Continue</button>
          </>
        )}
      </div>
    </>
  );
}
