import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDraft } from '../../components/BookingDraft.jsx';
import Header from '../../components/Header.jsx';
import Icon, { CAT_ICON } from '../../components/icons.jsx';
import { CATEGORIES } from '../../utils.js';

export default function NewRequest() {
  const { setDraft } = useDraft();
  const nav = useNavigate();
  const [text, setText] = useState('');
  const ok = text.trim().length >= 3;
  const go = (e) => { e.preventDefault(); if (!ok) return; setDraft({ description: text.trim(), category: '', aiCategory: '', aiIssue: '', aiUrgency: '', requestId: '' }); nav('/diagnosis', { state: { description: text.trim() } }); };
  return (
    <>
      <Header />
      <div className="screen">
        <form onSubmit={go}>
          <div className="hero"><span className="badge"><Icon name="wrench" size={20} /></span><h1>What's broken? We'll find who can fix it</h1></div>
          <div className="search-box"><Icon name="search" size={18} /><input aria-label="Describe your problem" placeholder="Describe your problem" value={text} onChange={(e) => setText(e.target.value)} /></div>
          <button className="btn" disabled={!ok}>Get started<Icon name="arrow" size={16} /></button>
        </form>
        <div className="eyebrow center" style={{ margin: '24px 0 14px', fontSize: 10.5 }}>Or choose a specialty</div>
        <div className="cat-grid">
          {CATEGORIES.map((c) => (
            <Link key={c.key} to={`/choose/${c.key}`} className="cat" onClick={() => setDraft({ description: text.trim(), category: c.key, aiCategory: '', aiIssue: '', aiUrgency: '', requestId: '' })}>
              <span className="ic-chip"><Icon name={CAT_ICON[c.key]} size={20} /></span>{c.label}
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
