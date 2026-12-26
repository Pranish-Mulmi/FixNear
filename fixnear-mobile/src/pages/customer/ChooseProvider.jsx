import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { useAsync } from '../../hooks.js';
import { useDraft } from '../../components/BookingDraft.jsx';
import Header from '../../components/Header.jsx';
import Icon from '../../components/icons.jsx';
import { Async, Empty, Stepper } from '../../components/ui.jsx';
import { fmtNPR } from '../../utils.js';

export default function ChooseProvider() {
  const { key } = useParams();
  const nav = useNavigate();
  const { draft } = useDraft();
  const state = useAsync(() => api(`/providers?category=${encodeURIComponent(key)}&sort=rating`), [key]);
  const [sel, setSel] = useState('');
  useEffect(() => { if (state.data?.length && !sel) setSel(state.data[0]._id); }, [state.data, sel]);
  return (
    <>
      <Header back to={draft.aiCategory ? '/diagnosis' : '/new'} title="Choose Provider" />
      <div className="screen no-tabbar">
        <Stepper n={3} />
        <h1 className="big-title" style={{ fontSize: 22 }}>Choose a provider</h1>
        <Async state={state} empty={(d) => (!d || !d.length) && <Empty icon="search">No approved providers in this category yet.</Empty>}>
          {(list) => (
            <>
              {list.map((p) => (
                <button key={p._id} className={`pick${sel === p._id ? ' sel' : ''}`} onClick={() => setSel(p._id)} role="radio" aria-checked={sel === p._id}>
                  <span className="radio" />
                  <span style={{ flex: 1, minWidth: 0 }}><div className="nm">{p.businessName}</div><div className="sub"><Icon name="star" size={13} fill="#E39A3B" className="" />{Number(p.ratingAvg || 0).toFixed(1)} ({p.reviewCount || 0})</div></span>
                  <span className="price">{p.priceHr ? `${fmtNPR(p.priceHr)} / hr` : p.priceLabel}</span>
                </button>
              ))}
              <button className="btn" style={{ marginTop: 34 }} disabled={!sel} onClick={() => nav(`/schedule/${sel}`)}>Continue</button>
            </>
          )}
        </Async>
      </div>
    </>
  );
}
