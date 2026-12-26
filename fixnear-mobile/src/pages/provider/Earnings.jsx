import { api } from '../../api.js';
import { useAsync } from '../../hooks.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { useNotifications } from '../../components/Notifications.jsx';
import Header from '../../components/Header.jsx';
import Icon, { CAT_ICON } from '../../components/icons.jsx';
import { AppVersion, MenuList, ProfileHead } from '../../components/ProfileShell.jsx';
import { Async, Empty } from '../../components/ui.jsx';
import { categoryLabel, fmtDay } from '../../utils.js';

const net = (r) => Number(r.price || 0) - Number(r.commissionAmount || 0);
const when = (r) => fmtDay(r.updatedAt || r.createdAt, true).split(',')[0];

export default function Earnings() {
  const { user, logout } = useAuth();
  const { unread } = useNotifications();
  const state = useAsync(async () => {
    const [stats, list, qr] = await Promise.all([api('/providers/me/stats'), api('/requests/incoming'), api('/providers/me/payment-qr').catch(() => ({ paymentQr: null }))]);
    return { stats, list, qr: qr?.paymentQr || null };
  }, []);
  return (
    <>
      <Header profilePath="/provider/profile" />
      <div className="screen">
        <Async state={state}>
          {({ stats, list, qr }) => {
            const paid = list.filter((r) => r.status === 'completed' && r.finalPaid).sort((a, b) => String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt)));
            const now = new Date();
            const month = paid.filter((r) => { const d = new Date(r.updatedAt || r.createdAt); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).reduce((s, r) => s + net(r), 0);
            return (
              <>
                <ProfileHead name={user.name} badgeIcon="wrench" sub={<span style={{ display: 'inline-flex', gap: 5, alignItems: 'center' }}><Icon name="star" size={15} fill="#E39A3B" className="" /><b style={{ color: 'var(--ink)' }}>{Number(stats.ratingAvg || 0).toFixed(1)}</b> ({stats.reviewCount} reviews)</span>} />
                <div className="tiles" style={{ marginTop: 0 }}>
                  <div className="tile"><span className="tile-ic"><Icon name="money" size={16} /></span><span className="num" style={{ fontSize: 21 }}>NPR {month.toLocaleString('en-IN')}</span><span className="lbl">This month's earnings</span></div>
                  <div className="tile"><span className="tile-ic"><Icon name="checkc" size={16} /></span><span className="num">{stats.completed}</span><span className="lbl">Completed jobs</span></div>
                </div>
                <div className="row-between section-h"><span style={{ fontWeight: 600, fontSize: 15 }}>Recent payouts</span><span className="muted small" style={{ fontWeight: 400 }}>Latest</span></div>
                {!paid.length ? <Empty icon="money">Payouts appear here once customers pay in full.</Empty> : (
                  <div className="card list">{paid.slice(0, 4).map((r) => (
                    <div key={r._id} className="row"><span className="ic-chip"><Icon name={CAT_ICON[r.category]} size={18} /></span><span className="row-main"><b>{r.aiIssue || categoryLabel(r.category)}</b><small>Completed · {when(r)}</small></span><b style={{ color: 'var(--brown)', fontSize: 14, whiteSpace: 'nowrap' }}>+ NPR {net(r).toLocaleString('en-IN')}</b></div>
                  ))}</div>
                )}
                <div style={{ height: 6 }} />
                <MenuList rows={[
                  { to: '/provider/payment-qr', icon: 'qr', label: 'Payment QR', hint: qr ? 'Saved' : 'Not set' },
                  { to: '/provider/business', icon: 'toolbox', label: 'Business profile' },
                  { to: '/provider/bills', icon: 'receipt', label: 'Bills & receipts' },
                  { to: '/provider/notifications', icon: 'bell', label: 'Notifications', hint: unread ? `${unread} new` : null },
                  { onClick: logout, icon: 'logout', label: 'Log out', danger: true },
                ]} />
                <AppVersion />
              </>
            );
          }}
        </Async>
      </div>
    </>
  );
}
