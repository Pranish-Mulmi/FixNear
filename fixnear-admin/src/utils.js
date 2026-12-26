export const CATEGORIES = [
  { key: 'plumbing', label: 'Plumbing', icon: '🔧' },
  { key: 'electrical', label: 'Electrical', icon: '⚡' },
  { key: 'computer_repair', label: 'Computer repair', icon: '💻' },
  { key: 'mobile_repair', label: 'Mobile repair', icon: '📱' },
  { key: 'vehicle_repair', label: 'Vehicle repair', icon: '🚗' },
  { key: 'cleaning', label: 'Cleaning', icon: '🧹' },
  { key: 'ac_repair', label: 'AC repair', icon: '❄️' },
  { key: 'furniture_repair', label: 'Furniture repair', icon: '🪑' },
];
export const categoryLabel = (k) => CATEGORIES.find((c) => c.key === k)?.label || k || '—';
export const categoryIcon = (k) => CATEGORIES.find((c) => c.key === k)?.icon || '🧰';

// The single NPR formatter: "Rs. 1,200"
export const fmtNPR = (n) => `Rs. ${Number(n || 0).toLocaleString('en-US')}`;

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
export const ticketId = (r) => `#FN-${String(r?._id || r || '').slice(-5).toUpperCase()}`;

// "FN-2214" -> "#FN-2214"
export const ticketLabel = (no) => (no ? `#${String(no).replace(/^#/, '')}` : '—');

export const STATUS = {
  pending: { label: 'Pending', cls: 'pill-amber' },
  accepted: { label: 'In progress', cls: 'pill-teal' },
  completed: { label: 'Completed', cls: 'pill-green' },
  declined: { label: 'Declined', cls: 'pill-red' },
  cancelled: { label: 'Cancelled', cls: 'pill-gray' },
};

// populated refs can be an object or a bare id
export const refObj = (v) => (v && typeof v === 'object' ? v : null);
export const roleHome = (role) => (role === 'admin' ? '/admin' : role === 'provider' ? '/provider' : '/home');
