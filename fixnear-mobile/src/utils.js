export const CATEGORIES = [
  { key: 'plumbing', label: 'Plumbing' },
  { key: 'electrical', label: 'Electrical' },
  { key: 'computer_repair', label: 'Computer repair' },
  { key: 'mobile_repair', label: 'Mobile repair' },
  { key: 'vehicle_repair', label: 'Vehicle repair' },
  { key: 'cleaning', label: 'Cleaning' },
  { key: 'ac_repair', label: 'AC repair' },
  { key: 'furniture_repair', label: 'Furniture repair' },
];
export const categoryLabel = (k) => CATEGORIES.find((c) => c.key === k)?.label || k || '—';

// The single NPR formatter: "Rs. 1,200"
export const fmtNPR = (n) => `Rs. ${Number(n || 0).toLocaleString('en-IN')}`;

export const DEPOSIT_RATE = 0.3;
export const depositOf = (price) => Math.round(Number(price || 0) * DEPOSIT_RATE);

export const initials = (name) => (name || '?').trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();

export function fmtDate(d) {
  if (!d) return '—';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return String(d);
  return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
export function fmtDateTime(d) {
  if (!d) return '—';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return String(d);
  return `${fmtDate(dt)}, ${dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
}
export function timeAgo(d) {
  const s = Math.max(0, (Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return fmtDate(d);
}
export const ticketId = (r) => (r?.ticketNo ? `#${String(r.ticketNo).replace(/^#/, '')}` : `#FN-${String(r?._id || r || '').slice(-5).toUpperCase()}`);
export const WALLET_LABEL = { khalti: 'Khalti', esewa: 'eSewa', fonepay: 'Fonepay', googlepay: 'Google Pay' };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const isoDay = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
// "Oct 25" (+ "Today, " / "Tomorrow, " when withRel)
export function fmtDay(v, withRel = false) {
  if (!v) return '—';
  const dt = new Date(String(v).length === 10 ? `${v}T00:00:00` : v);
  if (Number.isNaN(dt.getTime())) return String(v);
  const base = `${MON[dt.getMonth()]} ${dt.getDate()}`;
  if (!withRel) return base;
  const t = new Date(); const tm = new Date(Date.now() + 864e5);
  if (isoDay(dt) === isoDay(t)) return `Today, ${base}`;
  if (isoDay(dt) === isoDay(tm)) return `Tomorrow, ${base}`;
  return base;
}
export { isoDay };
export const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

export const STATUS = {
  pending: { label: 'Pending', cls: 'pill-amber' },
  accepted: { label: 'In progress', cls: 'pill-amber' },
  completed: { label: 'Completed', cls: 'pill-gray' },
  declined: { label: 'Declined', cls: 'pill-red' },
  cancelled: { label: 'Cancelled', cls: 'pill-gray' },
};

// populated refs can be an object or a bare id
export const refObj = (v) => (v && typeof v === 'object' ? v : null);
export const roleHome = (role) => (role === 'admin' ? '/admin' : role === 'provider' ? '/provider' : '/home');
