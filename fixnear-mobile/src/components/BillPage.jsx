import { useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAsync } from '../hooks.js';
import Header from './Header.jsx';
import Bill from './Bill.jsx';
import { Async } from './ui.jsx';

export default function BillPage({ viewer = 'customer', backTo, profilePath }) {
  const { id } = useParams();
  const state = useAsync(() => api(`/bills/${id}`), [id]);
  return (<><Header back to={backTo} title="Digital bill" profilePath={profilePath} /><div className="screen no-tabbar"><Async state={state}>{(b) => <Bill bill={b} viewer={viewer} />}</Async></div></>);
}
