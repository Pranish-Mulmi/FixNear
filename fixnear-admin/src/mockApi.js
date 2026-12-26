// Offline demo backend for the admin console (VITE_USE_MOCK=true). Data lives in localStorage.
const KEY = 'fixnear.admin.mockdb';
const day = (n) => new Date(Date.now() - n * 864e5).toISOString();
const fail = (status, message, extra) => Object.assign(new Error(message), { status, data: { message, ...extra } });

const DOCS = (n = 3, tag = 'hvac') => [
  { label: 'Citizenship', fileName: 'citizenship_front_back.pdf', size: '1.4 MB', status: 'uploaded' },
  { label: 'CTEVT License', fileName: `ctevt_${tag}_level3.pdf`, size: '2.1 MB', status: 'uploaded' },
  { label: 'PAN/VAT', fileName: 'pan_vat_registration_2081.pdf', size: '980 KB', status: 'uploaded' },
].map((d, i) => (i < n ? d : { ...d, fileName: '', size: '', status: 'missing' }));

function seed() {
  const P = (i, businessName, category, city, area, verificationStatus, d, docs, note = '', owner = 'Owner') => ({
    _id: `prov${i}`, businessName, category, location: { city, area }, verificationStatus, appliedAt: day(d), createdAt: day(d),
    documents: docs, verificationNote: note, userId: { name: owner, email: `p${i}@example.com` },
  });
  const providers = [
    P(1, 'Apex Coolers Pvt Ltd', 'ac_repair', 'Lalitpur', 'Patan', 'pending', 50, DOCS(3), 'All three documents are legible and match the registered business address in Patan.'),
    P(2, 'Himalayan Spark', 'electrical', 'Kathmandu', 'Lazimpat', 'pending', 6, DOCS(3, 'electric')),
    P(3, 'Kathmandu Drain & Flow', 'plumbing', 'Bhaktapur', 'Thimi', 'pending', 4, DOCS(2, 'plumb')),
    P(4, 'Everest Tech Lab', 'computer_repair', 'Kathmandu', 'Baneshwor', 'pending', 2, DOCS(3, 'it')),
    P(5, 'Sunrise Mobile Care', 'mobile_repair', 'Kathmandu', 'Koteshwor', 'flagged', 20, DOCS(2, 'mobile'), 'PAN number does not match the business name.'),
    P(6, 'QuickWheel Garage', 'vehicle_repair', 'Lalitpur', 'Kupondole', 'flagged', 15, DOCS(1, 'auto'), 'License expired.'),
  ];
  const names = ['Ramesh Thapa', 'Suman Maharjan', 'Dipak Karki', 'Hari Bista', 'Sagar Shrestha', 'Bijay Tamang', 'Anil Gurung', 'Kamal Joshi', 'Narayan Rai', 'Sunil Basnet', 'Prem Lama', 'Deepak Pandey', 'Rajan KC', 'Milan Sharma', 'Santosh Magar', 'Binod Khadka', 'Tek Bahadur', 'Roshan Dahal'];
  const cats = ['plumbing', 'electrical', 'ac_repair', 'cleaning', 'furniture_repair', 'computer_repair'];
  const areas = [['Kathmandu', 'Baneshwor'], ['Lalitpur', 'Patan'], ['Bhaktapur', 'Suryabinayak'], ['Kathmandu', 'Chabahil']];
  names.forEach((n, i) => providers.push(P(10 + i, `${n.split(' ')[0]} Services`, cats[i % 6], ...areas[i % 4], 'approved', 60 + i * 5, DOCS(3), '', n)));

  const R = (n, title, category, customer, address, provider, status, price, d) => ({
    _id: `req${n}`, ticketNo: `FN-${n}`, title, category, customerId: { name: customer }, providerId: provider ? { businessName: provider } : null,
    address, status, price, createdAt: day(d),
  });
  const requests = [
    R(2214, 'Plumbing Leak Repair', 'plumbing', 'Aarav Shrestha', 'Baneshwor', 'Ramesh Thapa', 'accepted', 2400, 0.2),
    R(2213, 'Electrical Wiring Check', 'electrical', 'Sita Gurung', 'Patan', null, 'pending', 1850, 0.4),
    R(2212, 'AC Filter & Gas Refill', 'ac_repair', 'Bikram Rana', 'Baluwatar', 'Suman Maharjan', 'completed', 3200, 1),
    R(2211, 'Water Pump Installation', 'plumbing', 'Nisha Adhikari', 'Chabahil', 'Dipak Karki', 'accepted', 4500, 1.2),
    R(2210, 'Carpentry Door Hinge Fix', 'furniture_repair', 'Prakash Tamang', 'Baneshwor', null, 'pending', 1200, 1.5),
    R(2209, 'Deep Home Cleaning', 'cleaning', 'Rohan Tamang', 'Patan', 'Sagar Services', 'completed', 6100, 2),
    R(2208, 'Laptop Screen Replacement', 'computer_repair', 'Meena Joshi', 'Patan', 'Hari Bista', 'completed', 9600, 2.5),
    R(2207, 'Inverter Battery Service', 'electrical', 'Kiran Poudel', 'Baluwatar', 'Ramesh Thapa', 'completed', 12400, 3),
    R(2206, 'Geyser Repair', 'electrical', 'Anita Basnet', 'Koteshwor', 'Anil Services', 'completed', 18000, 4),
    R(2205, 'Kitchen Sink Unclogging', 'plumbing', 'Sunil Lama', 'Thimi', 'Kamal Services', 'completed', 25000, 5),
    R(2204, 'Wardrobe Assembly', 'furniture_repair', 'Pooja Karki', 'Lazimpat', null, 'pending', 3500, 5.5),
    R(2203, 'Sofa Re-upholstery', 'furniture_repair', 'Dev Rai', 'Kupondole', null, 'cancelled', 8000, 6),
  ];
  const T = (n, ticket, customer, amount, status, d) => ({ id: `TXN-${n}`, ticketNo: ticket, customer, amount, kind: status === 'Released' ? 'final' : 'deposit', gateway: ['Khalti', 'eSewa', 'Fonepay'][n % 3], status, date: day(d) });
  const payments = [
    T(90482, 'FN-2214', 'Aarav Shrestha', 720, 'Held', 0.2), T(90481, 'FN-2212', 'Bikram Rana', 3040, 'Released', 1),
    T(90479, 'FN-2209', 'Rohan Tamang', 5795, 'Released', 2), T(90476, 'FN-2203', 'Dev Rai', 2400, 'Refunded', 6),
    T(90474, 'FN-2211', 'Nisha Adhikari', 1350, 'Held', 1.2), T(90470, 'FN-2208', 'Meena Joshi', 9120, 'Released', 2.5),
    T(90468, 'FN-2213', 'Sita Gurung', 555, 'Held', 0.4), T(90465, 'FN-2210', 'Prakash Tamang', 360, 'Refunded', 3),
  ];
  return {
    providers, requests, payments,
    weekly: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => ({ day: d, requested: [46, 62, 52, 74, 82, 68, 38][i], completed: [38, 54, 46, 68, 74, 60, 31][i] })),
    commissionWeekly: [['Week 1', 38200, 590000], ['Week 2', 51900, 830000], ['Week 3', 44650, 940000], ['Week 4', 49500, 720000]].map(([label, commission, payouts]) => ({ label, commission, payouts })),
    totals: { requestsBase: 1470, providersBase: 310, gross: 3685000, depositsHeld: 412850 },
  };
}

function load() {
  try { const r = JSON.parse(localStorage.getItem(KEY)); if (r?.providers) return r; } catch { /* reseed */ }
  const db = seed(); save(db); return db;
}
function save(db) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* ignore */ } }

export async function mockApi(path, { method = 'GET', body, session } = {}) {
  await new Promise((r) => setTimeout(r, 120));
  const url = new URL(path, 'http://mock');
  const p = url.pathname; const q = url.searchParams; const m = method.toUpperCase();

  if (p === '/auth/login' && m === 'POST') {
    const email = String(body?.email || '').toLowerCase();
    const users = {
      'admin@fixnear.com': { _id: 'u_admin', name: 'Admin', email, role: 'admin' },
      'customer@example.com': { _id: 'u_cust', name: 'Demo Customer', email, role: 'customer' },
    };
    const u = users[email];
    if (!u || body?.password !== 'password123') throw fail(401, 'Invalid email or password');
    if (body?.expectedRole && body.expectedRole !== u.role) throw fail(403, `This is a ${u.role} account`, { actualRole: u.role });
    return { token: `mock-${u.role}-token`, user: u };
  }
  if (p === '/auth/me') {
    if (!session?.token) throw fail(401, 'Not signed in');
    return { user: session.user };
  }
  if (!session?.token) throw fail(401, 'Not signed in');
  if (session.user?.role !== 'admin') throw fail(403, 'Admin access required');

  const db = load();
  const norm = (s) => String(s || '').toLowerCase();

  if (p === '/admin/overview') {
    const done = db.requests.filter((r) => r.status === 'completed');
    return {
      totalRequests: db.totals.requestsBase + db.requests.length,
      activeJobs: db.requests.filter((r) => r.status === 'accepted').length,
      pendingVerification: db.providers.filter((x) => x.verificationStatus === 'pending').length,
      activeProviders: db.totals.providersBase + db.providers.filter((x) => x.verificationStatus === 'approved').length,
      commissionEarned: 184250 + done.length * 0,
      recent: [...db.requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5),
      weekly: db.weekly,
    };
  }
  if (p === '/admin/commission') {
    const ledger = db.requests.filter((r) => r.status === 'completed').map((r) => {
      const commission = Math.round(r.price * 0.05);
      return { id: r._id, ticketNo: r.ticketNo, provider: r.providerId?.businessName, category: r.category, price: r.price, deposit: Math.round(r.price * 0.3), commission, providerSettlement: r.price - commission, gateway: 'Khalti', date: r.createdAt };
    });
    const gross = db.totals.gross; const platformRevenue = Math.round(gross * 0.05);
    return { grossVolume: gross, platformRevenue, providerSettlements: gross - platformRevenue, depositsHeld: db.totals.depositsHeld, ledger, weekly: db.commissionWeekly };
  }
  if (p === '/admin/providers' && m === 'GET') {
    const s = q.get('status');
    return db.providers.filter((x) => !s || x.verificationStatus === s);
  }
  const vm = p.match(/^\/admin\/providers\/([^/]+)\/verification$/);
  if (vm && m === 'PATCH') {
    const x = db.providers.find((y) => y._id === vm[1]);
    if (!x) throw fail(404, 'Provider not found');
    if (!['approved', 'flagged', 'pending'].includes(body?.status)) throw fail(400, 'Invalid status');
    x.verificationStatus = body.status; x.verificationNote = body.note || '';
    save(db); return x;
  }
  if (p === '/admin/requests') {
    const s = q.get('status'); const t = norm(q.get('search'));
    return db.requests.filter((r) => (!s || r.status === s) && (!t || norm(`${r.ticketNo} ${r.title} ${r.customerId.name} ${r.address} ${r.providerId?.businessName || ''}`).includes(t)));
  }
  if (p === '/admin/payments') {
    const s = norm(q.get('status')); const t = norm(q.get('search'));
    return {
      summary: { depositsHeld: db.totals.depositsHeld, commissionEarned: Math.round(db.totals.gross * 0.05), providerPayouts: db.totals.gross - Math.round(db.totals.gross * 0.05) },
      items: db.payments.filter((x) => (!s || norm(x.status) === s) && (!t || norm(`${x.id} ${x.ticketNo} ${x.customer}`).includes(t))),
    };
  }
  throw fail(404, `Mock: no route ${m} ${p}`);
}
