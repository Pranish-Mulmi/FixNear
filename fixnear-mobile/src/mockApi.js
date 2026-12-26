// In-browser mock of the FixNear API (same shapes as docs/API.md, incl. v3.1: ticketNo + provider payment QR).
// Enabled with VITE_USE_MOCK=true. Data lives in localStorage ('fixnear.mobile.mockdb') so it survives refresh.
// Demo accounts (password: password123): customer@example.com, techfix@example.com, quickpipe@example.com (providers)
const KEY = 'fixnear.mobile.mockdb';
const DEPOSIT = 0.3, COMMISSION = 0.05;
const id = () => Math.random().toString(16).slice(2, 10) + Date.now().toString(16).slice(-6);
const iso = (d = 0) => new Date(Date.now() - d * 864e5).toISOString();
const fail = (status, message, extra) => { throw Object.assign(new Error(message), { status, data: { message, ...extra } }); };

const KEYWORDS = {
  plumbing: ['tap', 'leak', 'pipe', 'drain', 'toilet', 'sink', 'geyser', 'water', 'tank', 'flush', 'basin', 'bathroom'],
  electrical: ['wire', 'wiring', 'switch', 'socket', 'power', 'fuse', 'bulb', 'light', 'inverter', 'shock', 'sparks', 'mcb', 'fan'],
  computer_repair: ['laptop', 'computer', 'pc', 'windows', 'virus', 'keyboard', 'monitor', 'wifi', 'printer', 'ssd', 'boot'],
  mobile_repair: ['phone', 'mobile', 'screen', 'battery', 'charging', 'iphone', 'samsung', 'cracked', 'display'],
  vehicle_repair: ['bike', 'car', 'scooter', 'engine', 'tyre', 'tire', 'brake', 'clutch', 'puncture', 'motorbike'],
  cleaning: ['clean', 'dust', 'sofa', 'carpet', 'mop', 'deep clean', 'kitchen clean', 'stain', 'sanitize'],
  ac_repair: ['ac', 'air conditioner', 'cooling', 'compressor', 'gas refill', 'split ac', 'not cooling'],
  furniture_repair: ['chair', 'table', 'wardrobe', 'door', 'cupboard', 'drawer', 'sofa frame', 'carpenter', 'wood', 'bed'],
};
const ISSUE = { plumbing: 'Leak or blockage', electrical: 'Wiring or power fault', computer_repair: 'Computer fault', mobile_repair: 'Phone hardware issue', vehicle_repair: 'Vehicle mechanical issue', cleaning: 'Cleaning service', ac_repair: 'AC not cooling', furniture_repair: 'Broken furniture' };

// decorative pseudo-QR (SVG data URL) used for the seeded demo provider
function demoQr(seedStr) {
  let h = 7; for (const c of seedStr) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  let rects = ''; const N = 25;
  const finder = (x, y) => (x < 7 && y < 7) || (x > N - 8 && y < 7) || (x < 7 && y > N - 8);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let on;
    if (finder(x, y)) { const fx = x % (N - 7) % 18, fy = y % (N - 7) % 18; const m = Math.max(Math.abs((x < 7 ? x : x - (N - 7)) - 3), Math.abs((y < 7 ? y : y - (N - 7)) - 3)); on = m !== 2; void fx; void fy; }
    else { h = (h * 1103515245 + 12345) >>> 0; on = (h >> 16) & 1; }
    if (on) rects += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
  }
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${N + 4} ${N + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${N + 4}" height="${N + 4}" fill="#fff"/><g fill="#1a1a1a">${rects}</g></svg>`);
}

function seed() {
  const prov = (n, e, cat, hr, area, r, rc, st = 'approved', pri = '-', note = '') => ({
    _id: 'p_' + e.split('@')[0], userEmail: e, businessName: n, category: cat, bio: '', priceHr: hr, priceLabel: `Rs. ${hr}/hr`,
    ratingAvg: r, reviewCount: rc, paymentQr: null, phone: '98' + Math.floor(10000000 + Math.random() * 8e7), location: { area },
    verificationStatus: st, verified: st === 'approved', verificationPriority: pri, verificationNote: note,
    documents: ['Citizenship ID (front/back)', 'Trade license / business reg.', 'Profile photo', 'Police clearance'].map((label) => ({ label, status: st === 'approved' ? 'verified' : 'submitted' })),
  });
  const providers = [
    prov('TechFix Kathmandu', 'techfix@example.com', 'computer_repair', 800, 'Baneshwor', 4.8, 142),
    prov('Himal Electricals', 'himal@example.com', 'electrical', 700, 'Chabahil', 4.6, 98),
    prov('QuickPipe Plumbing', 'quickpipe@example.com', 'plumbing', 600, 'Baneshwor', 4.7, 76),
    prov('MobiCare', 'mobicare@example.com', 'mobile_repair', 500, 'Kalanki', 4.9, 210),
    prov('CoolFix AC Services', 'coolfix@example.com', 'ac_repair', 1000, 'Patan', 4.5, 54),
    prov('SafeDrive Auto', 'safedrive@example.com', 'vehicle_repair', 900, 'Gongabu', 4.6, 61),
    prov('Shrestha Plumbing Works', 'shresthaplumbing@example.com', 'plumbing', 600, 'Baneshwor', 0, 0, 'pending', 'high', 'Trade license number does not match confidently - manual check.'),
    prov('Tamang Electro Fix', 'tamangelectro@example.com', 'electrical', 700, 'Chabahil', 0, 0, 'pending', 'medium'),
    prov('Adhikari Auto Works', 'adhikariauto@example.com', 'vehicle_repair', 900, 'Gongabu', 0, 0, 'flagged', 'high', 'Document photo looks edited.'),
  ];
  const users = [
    { id: 'u_customer', name: 'Demo Customer', email: 'customer@example.com', role: 'customer', providerId: null },
    { id: 'u_admin', name: 'FixNear Admin', email: 'admin@fixnear.com', role: 'admin', providerId: null },
    ...providers.map((p) => ({ id: 'u_' + p._id, name: p.businessName, email: p.userEmail, role: 'provider', providerId: p._id })),
  ];
  let tn = 2100;
  const mkReq = (pid, category, description, price, status, dep, fin, days) => {
    const depositAmount = Math.round(price * DEPOSIT), commissionAmount = Math.round(price * COMMISSION);
    return { _id: 'r_' + id(), ticketNo: `FN-${++tn}`, updatedAt: iso(days), customerId: 'u_customer', providerId: pid, category, description, aiCategory: category, aiIssue: ISSUE[category], aiUrgency: 'Medium',
      status, scheduledDate: iso(-2).slice(0, 10), scheduledTime: '15:00 - 16:00', address: 'Baluwatar Ward 4, House #42', notes: '', photoUrl: null,
      price, depositAmount, depositPaid: dep, finalAmount: price - depositAmount, finalPaid: fin, paymentGateway: dep ? 'khalti' : null,
      commissionAmount, providerSettlement: price - commissionAmount - depositAmount, escrowStatus: fin ? 'released' : dep ? 'held' : 'awaiting', billId: null, reviewed: false, createdAt: iso(days) };
  };
  const requests = [
    mkReq('p_mobicare', 'mobile_repair', 'Phone screen cracked after a fall', 2000, 'pending', false, false, 0),
    mkReq('p_coolfix', 'ac_repair', 'AC is not cooling the room', 4000, 'accepted', true, false, 1),
    mkReq('p_quickpipe', 'plumbing', 'Kitchen tap leaking badly', 2400, 'completed', true, false, 2),
    mkReq('p_techfix', 'computer_repair', 'Laptop running very slow, maybe a virus', 3200, 'completed', true, true, 6),
    mkReq('p_techfix', 'computer_repair', 'Laptop fan is loud and the keyboard is not responding', 1800, 'pending', true, false, 0.2),
    mkReq('p_techfix', 'computer_repair', 'Wi-Fi keeps dropping on my desktop PC', 1600, 'pending', false, false, 0.1),
    mkReq('p_quickpipe', 'plumbing', 'Under-sink pipe is dripping steadily', 1425, 'completed', true, true, 3),
  ];
  requests[4].aiIssue = 'Cooling fan and keyboard fault'; requests[4].aiUrgency = 'High';
  providers.find((x) => x._id === 'p_quickpipe').paymentQr = { wallet: 'khalti', accountName: 'QuickPipe Plumbing', image: demoQr('quickpipe'), updatedAt: iso(1) };
  const db = { users, providers, requests, payments: [], bills: [], reviews: [], notifications: [], counter: 0, ticketCounter: tn };
  issueBill(db, requests[3]); issueBill(db, requests[6]);
  db.notifications.push({ _id: id(), userId: 'u_customer', type: 'payment', title: 'Job done - pay remaining', body: 'QuickPipe Plumbing finished. Pay the remaining amount to get your bill.', requestId: requests[2]._id, read: false, createdAt: iso(0.1) });
  return db;
}

function load() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) return d; } catch { /* ignore */ } const d = seed(); save(d); return d; }
function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* ignore */ } }
export function resetMock() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } }

function issueBill(db, r) {
  if (r.billId) return db.bills.find((b) => b._id === r.billId);
  const prov = db.providers.find((p) => p._id === r.providerId), cust = db.users.find((u) => u.id === r.customerId);
  db.counter += 1;
  const bill = { _id: 'b_' + id(), billNo: `FN-${new Date().getFullYear()}-${String(db.counter).padStart(6, '0')}`, requestId: r._id, customerId: r.customerId, providerId: r.providerId,
    customer: { name: cust.name, email: cust.email }, provider: { businessName: prov.businessName, phone: prov.phone }, category: r.category, description: r.description, address: r.address, serviceDate: r.scheduledDate,
    lineItems: [{ label: 'Service charge', amount: r.price }, { label: 'Less: deposit paid', amount: -r.depositAmount }, { label: 'Remaining paid', amount: r.finalAmount }],
    subtotal: r.price, depositPaid: r.depositAmount, finalPaid: r.finalAmount, commission: r.commissionAmount, providerNet: r.price - r.commissionAmount, gateways: [r.paymentGateway || 'khalti'], issuedAt: new Date().toISOString() };
  db.bills.push(bill); r.billId = bill._id; return bill;
}
const note = (db, userId, type, title, body, requestId) => db.notifications.push({ _id: id(), userId, type, title, body, requestId, read: false, createdAt: new Date().toISOString() });
const pubReq = (db, r, populate) => {
  const out = { ...r };
  if (populate === 'customer') { const u = db.users.find((x) => x.id === r.customerId); out.customerId = { _id: u.id, name: u.name, email: u.email }; }
  else { const p = db.providers.find((x) => x._id === r.providerId); out.providerId = pubProv(p); }
  return out;
};
const pubProv = (p) => { const { userEmail, paymentQr, ...rest } = p; return { ...rest, hasPaymentQr: !!paymentQr, paymentQrWallet: paymentQr?.wallet || null }; };
const withAdmin = (db, p) => { const u = db.users.find((x) => x.providerId === p._id); return { ...pubProv(p), userId: { _id: u?.id, name: u?.name, email: u?.email } }; };

export async function mockApi(path, { method = 'GET', body, session } = {}) {
  await new Promise((r) => setTimeout(r, 120));
  const db = load();
  const [p, qs] = path.split('?'); const q = new URLSearchParams(qs || ''); const seg = p.split('/').filter(Boolean); const m = method.toUpperCase();
  const me = session?.token?.startsWith('mock.') ? db.users.find((u) => u.id === session.token.slice(5)) : null;
  const need = (...roles) => { if (!me) fail(401, 'Missing or invalid Authorization header'); if (roles.length && !roles.includes(me.role)) fail(403, `This action requires role: ${roles.join(' or ')}`); };
  const pub = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, providerId: u.providerId });
  const done = (v) => { save(db); return v; };

  // ---- auth ----
  if (p === '/auth/login' && m === 'POST') {
    const u = db.users.find((x) => x.email === String(body.email || '').toLowerCase());
    if (!u) fail(401, 'No account found with this email - please register first.');
    if (u.password ? body.password !== u.password : body.password !== 'password123') fail(401, 'Incorrect password.');
    if (body.expectedRole && body.expectedRole !== u.role) fail(403, `This email is registered as a ${u.role}, not a ${body.expectedRole}. Switch tabs to log in.`, { actualRole: u.role });
    return { token: 'mock.' + u.id, user: pub(u) };
  }
  if (p === '/auth/register' && m === 'POST') {
    const { name, email, password, role, businessName, category, phone, ward } = body;
    if (!name?.trim()) fail(400, 'Name is required');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '')) fail(400, 'A valid email is required');
    if (!password || password.length < 6) fail(400, 'Password must be at least 6 characters');
    if (!['customer', 'provider'].includes(role)) fail(400, 'Role must be customer or provider');
    if (db.users.some((u) => u.email === email.toLowerCase())) fail(409, 'An account with this email already exists - log in instead.');
    const u = { id: 'u_' + id(), name: name.trim(), email: email.toLowerCase(), password, role, providerId: null };
    if (role === 'provider') {
      if (!businessName?.trim()) fail(400, 'Business name is required for provider accounts');
      if (!KEYWORDS[category]) fail(400, 'A valid service category is required for provider accounts');
      const pr = { _id: 'p_' + id(), userEmail: u.email, businessName: businessName.trim(), category, bio: '', priceHr: 500, priceLabel: 'Rs. 500/hr', ratingAvg: 0, reviewCount: 0, phone: phone || '', location: { area: ward || '' },
        verificationStatus: 'pending', verified: false, verificationPriority: 'medium', verificationNote: '', documents: [] };
      db.providers.push(pr); u.providerId = pr._id;
    }
    db.users.push(u); return done({ token: 'mock.' + u.id, user: pub(u) });
  }
  if (p === '/auth/me') { need(); return { user: pub(me) }; }

  // ---- public ----
  if (p === '/categories') return Object.keys(KEYWORDS).map((key) => ({ key, label: key.replace('_', ' ').replace(/^./, (c) => c.toUpperCase()) }));
  if (p === '/classify' && m === 'POST') {
    const text = String(body.description || '').toLowerCase(); let best = 'electrical', bs = 0;
    for (const [c, ws] of Object.entries(KEYWORDS)) { const s = ws.filter((w) => new RegExp(`\\b${w}\\b`).test(text)).length; if (s > bs) { bs = s; best = c; } }
    const urgent = /(urgent|emergency|sparks|shock|flood|burst|fire|smoke)/.test(text);
    return { category: best, issue: ISSUE[best], urgency: urgent ? 'High' : /(leak|not working|broken)/.test(text) ? 'Medium' : 'Low', source: 'mock-keywords' };
  }
  if (p === '/providers' && m === 'GET') {
    let l = db.providers.filter((x) => x.verificationStatus === 'approved' && (!q.get('category') || x.category === q.get('category')));
    if (q.get('sort') === 'rating') l = [...l].sort((a, b) => b.ratingAvg - a.ratingAvg);
    return l.map(pubProv);
  }
  if (p === '/providers/me/stats') {
    need('provider'); const mine = db.requests.filter((r) => r.providerId === me.providerId); const pr = db.providers.find((x) => x._id === me.providerId);
    return { pending: mine.filter((r) => r.status === 'pending').length, accepted: mine.filter((r) => r.status === 'accepted').length, completed: mine.filter((r) => r.status === 'completed').length,
      earnings: mine.filter((r) => r.finalPaid).reduce((s, r) => s + r.price - r.commissionAmount, 0), awaitingFinalPayment: mine.filter((r) => r.status === 'completed' && !r.finalPaid).length, ratingAvg: pr.ratingAvg, reviewCount: pr.reviewCount };
  }
  if (p === '/providers/me/payment-qr') {
    need('provider'); const pr = db.providers.find((x) => x._id === me.providerId);
    if (m === 'GET') return { paymentQr: pr.paymentQr || null };
    if (m === 'DELETE') { pr.paymentQr = null; return done({ ok: true }); }
    if (m === 'PUT') {
      const { wallet, accountName, image } = body || {};
      if (!['khalti', 'esewa', 'fonepay', 'googlepay'].includes(wallet)) fail(400, 'Invalid wallet');
      if (!/^data:image\/(png|jpeg);base64,/.test(image || '')) fail(400, 'Image must be a PNG or JPEG data URL');
      if (image.length > 600 * 1024 * 1.37) fail(400, 'Image is too large (max ~600 KB)');
      if (!String(accountName || '').trim()) fail(400, 'Account name is required');
      pr.paymentQr = { wallet, accountName: String(accountName).trim(), image, updatedAt: new Date().toISOString() };
      return done({ paymentQr: pr.paymentQr });
    }
  }
  if (seg[0] === 'providers' && seg[1]) {
    const pr = db.providers.find((x) => x._id === seg[1]); if (!pr) fail(404, 'Provider not found');
    if (m === 'PUT') { need('provider'); if (me.providerId !== pr._id) fail(403, 'You can only edit your own provider profile'); for (const k of ['businessName', 'bio', 'priceHr', 'priceLabel', 'phone']) if (body[k] !== undefined) pr[k] = body[k]; return done(pubProv(pr)); }
    return pubProv(pr);
  }

  // ---- requests ----
  if (p === '/requests' && m === 'POST') {
    need('customer'); const pr = db.providers.find((x) => x._id === body.providerId);
    if (!pr) fail(404, 'Provider not found'); if (pr.verificationStatus !== 'approved') fail(400, 'Provider is not approved');
    if (!body.description?.trim()) fail(400, 'description is required'); if (!body.address?.trim()) fail(400, 'address is required');
    if (pr.category !== body.category) fail(400, `${pr.businessName} does not serve the ${body.category} category`);
    const price = Number(body.price) > 0 ? Math.round(Number(body.price)) : pr.priceHr * 4, dep = Math.round(price * DEPOSIT), com = Math.round(price * COMMISSION);
    db.ticketCounter = (db.ticketCounter || 2100) + 1;
    const r = { _id: 'r_' + id(), ticketNo: `FN-${db.ticketCounter}`, updatedAt: new Date().toISOString(), customerId: me.id, providerId: pr._id, category: body.category, description: body.description.trim(), aiCategory: body.aiCategory || body.category, aiIssue: body.aiIssue || '', aiUrgency: body.aiUrgency || 'Medium',
      status: 'pending', scheduledDate: body.scheduledDate || '', scheduledTime: body.scheduledTime || '', address: body.address.trim(), notes: body.notes || '', photoUrl: body.photoUrl || null,
      price, depositAmount: dep, depositPaid: false, finalAmount: price - dep, finalPaid: false, paymentGateway: null, commissionAmount: com, providerSettlement: price - com - dep, escrowStatus: 'awaiting', billId: null, reviewed: false, createdAt: new Date().toISOString() };
    db.requests.unshift(r); return done(r);
  }
  if (p === '/requests/mine') { need('customer'); return db.requests.filter((r) => r.customerId === me.id).map((r) => pubReq(db, r)); }
  if (p === '/requests/incoming') { need('provider'); return db.requests.filter((r) => r.providerId === me.providerId).map((r) => pubReq(db, r, 'customer')); }
  if (seg[0] === 'requests' && seg[1]) {
    const r = db.requests.find((x) => x._id === seg[1]); if (!r) fail(404, 'Request not found');
    const okView = me && (me.role === 'admin' || r.customerId === me.id || r.providerId === me.providerId); if (!okView) fail(me ? 403 : 401, 'Not permitted');
    if (seg[2] === 'payment-qr' && m === 'GET') {
      if (me.role !== 'customer' || r.customerId !== me.id) fail(403, 'Not permitted');
      const q = db.providers.find((x) => x._id === r.providerId)?.paymentQr; if (!q) fail(404, 'The provider has not added a payment QR');
      return { wallet: q.wallet, accountName: q.accountName, image: q.image };
    }
    if (seg[2] === 'status' && m === 'PATCH') {
      const s = body.status;
      if (me.role === 'provider') {
        const allowed = { pending: ['accepted', 'declined'], accepted: ['completed'] };
        if (!allowed[r.status]?.includes(s)) fail(400, `Cannot move from ${r.status} to ${s}`);
        if (s === 'accepted' && !r.depositPaid) fail(400, 'The customer has not paid the deposit yet');
      } else if (me.role === 'customer') { if (s !== 'cancelled' || r.status !== 'pending') fail(400, 'Customers may only cancel a pending request'); } else fail(403, 'Not permitted');
      r.status = s; r.updatedAt = new Date().toISOString();
      if (s === 'declined' || s === 'cancelled') r.escrowStatus = r.depositPaid ? 'refunded' : 'cancelled';
      if (s === 'completed') note(db, r.customerId, 'payment', 'Job done - pay remaining', `Pay Rs. ${r.finalAmount} to receive your bill.`, r._id);
      if (s === 'accepted') note(db, r.customerId, 'booking', 'Booking accepted', 'Your provider accepted the booking.', r._id);
      return done(r);
    }
    return pubReq(db, r, me.role === 'provider' ? 'customer' : undefined);
  }

  // ---- payments (demo mode only: no real money moves) ----
  if (p === '/payments/config') return { simulated: true, gateways: ['khalti', 'esewa', 'fonepay', 'googlepay'].map((k) => ({ key: k, label: { khalti: 'Khalti', esewa: 'eSewa', fonepay: 'Fonepay', googlepay: 'Google Pay' }[k], mode: 'simulated' })) };
  if (p === '/payments/initiate' && m === 'POST') {
    need('customer'); const r = db.requests.find((x) => x._id === body.requestId && x.customerId === me.id); if (!r) fail(404, 'Request not found');
    if (body.kind === 'deposit' && (r.depositPaid || r.status !== 'pending')) fail(400, 'Deposit is not payable for this booking');
    if (body.kind === 'final' && !(r.status === 'completed' && r.depositPaid && !r.finalPaid)) fail(400, 'The remaining amount is not payable yet');
    const pay = { _id: 'pay_' + id(), requestId: r._id, customerId: me.id, kind: body.kind, amount: body.kind === 'deposit' ? r.depositAmount : r.finalAmount, gateway: body.gateway, status: 'initiated', mode: 'simulated', createdAt: new Date().toISOString() };
    db.payments.push(pay); return done({ paymentId: pay._id, amount: pay.amount, gateway: pay.gateway, mode: 'simulated', redirect: null });
  }
  if (seg[0] === 'payments' && seg[2] && ['simulate', 'verify'].includes(seg[2]) && m === 'POST') {
    need('customer'); const pay = db.payments.find((x) => x._id === seg[1]); if (!pay) fail(404, 'Payment not found');
    const r = db.requests.find((x) => x._id === pay.requestId); let bill = null;
    if (pay.status !== 'completed') {
      pay.status = 'completed';
      if (pay.kind === 'deposit') { r.depositPaid = true; r.escrowStatus = 'held'; r.paymentGateway = pay.gateway; note(db, r.customerId, 'payment', 'Deposit received', `Rs. ${pay.amount} is held until the job is done.`, r._id); note(db, 'u_' + r.providerId, 'booking', 'New booking confirmed', 'The customer paid the deposit. You can accept now.', r._id); }
      else { r.finalPaid = true; r.updatedAt = new Date().toISOString(); r.escrowStatus = 'released'; r.paymentGateway = pay.gateway; bill = issueBill(db, r); note(db, r.customerId, 'bill', 'Your digital bill is ready', bill.billNo, r._id); note(db, 'u_' + r.providerId, 'bill', 'Your digital bill is ready', bill.billNo, r._id); }
    } else if (r.billId) bill = db.bills.find((b) => b._id === r.billId);
    return done({ payment: pay, request: r, bill });
  }
  if (p === '/payments/mine') { need('customer'); return db.payments.filter((x) => x.customerId === me.id && (!q.get('requestId') || x.requestId === q.get('requestId'))); }

  // ---- bills / reviews / notifications / uploads ----
  if (p === '/bills/mine') { need(); return db.bills.filter((b) => me.role === 'admin' || b.customerId === me.id || b.providerId === me.providerId).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)); }
  if (seg[0] === 'bills' && seg[1] === 'by-request') { need(); const r = db.requests.find((x) => x._id === seg[2]); const b = db.bills.find((x) => x._id === r?.billId); if (!b) fail(404, 'Bill not found'); return b; }
  if (seg[0] === 'bills' && seg[1]) { need(); const b = db.bills.find((x) => x._id === seg[1]); if (!b) fail(404, 'Bill not found'); return b; }
  if (p === '/reviews' && m === 'POST') {
    need('customer'); const r = db.requests.find((x) => x._id === body.requestId && x.customerId === me.id); if (!r) fail(404, 'Request not found');
    if (!(r.status === 'completed' && r.finalPaid)) fail(400, 'You can review a job after it is completed and paid'); if (r.reviewed) fail(409, 'You already reviewed this job');
    const rating = Number(body.rating); if (!(rating >= 1 && rating <= 5)) fail(400, 'Rating must be 1-5');
    const pr = db.providers.find((x) => x._id === r.providerId); pr.ratingAvg = Math.round(((pr.ratingAvg * pr.reviewCount + rating) / (pr.reviewCount + 1)) * 10) / 10; pr.reviewCount += 1;
    r.reviewed = true; const rv = { _id: id(), providerId: r.providerId, rating, comment: body.comment || '', customerName: me.name, createdAt: new Date().toISOString() }; db.reviews.unshift(rv); return done(rv);
  }
  if (p === '/reviews') return db.reviews.filter((x) => x.providerId === q.get('providerId'));
  if (p === '/notifications') { need(); const items = db.notifications.filter((n) => n.userId === me.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)); return { unread: items.filter((n) => !n.read).length, items }; }
  if (p === '/notifications/read-all') { need(); db.notifications.forEach((n) => { if (n.userId === me.id) n.read = true; }); return done({ ok: true }); }
  if (seg[0] === 'notifications' && seg[2] === 'read') { need(); const n = db.notifications.find((x) => x._id === seg[1] && x.userId === me.id); if (n) n.read = true; return done({ ok: true }); }
  if (p === '/uploads/auth') fail(503, 'Photo upload is not available in demo mode');

  // ---- admin ----
  if (seg[0] === 'admin') {
    need('admin');
    if (p === '/admin/overview') {
      const done_ = db.requests.filter((r) => r.status === 'completed' && r.finalPaid);
      return { totalRequests: db.requests.length, activeJobs: db.requests.filter((r) => ['pending', 'accepted'].includes(r.status)).length, pendingVerification: db.providers.filter((x) => x.verificationStatus === 'pending').length,
        activeProviders: db.providers.filter((x) => x.verificationStatus === 'approved').length, commissionEarned: done_.reduce((s, r) => s + r.commissionAmount, 0), recent: db.requests.slice(0, 6).map((r) => ({ ...pubReq(db, r, 'customer'), providerId: { _id: r.providerId, businessName: db.providers.find((x) => x._id === r.providerId).businessName } })) };
    }
    if (p === '/admin/providers' && m === 'GET') return db.providers.filter((x) => !q.get('status') || x.verificationStatus === q.get('status')).map((x) => withAdmin(db, x));
    if (seg[1] === 'providers' && seg[3] === 'verification' && m === 'PATCH') {
      const pr = db.providers.find((x) => x._id === seg[2]); if (!pr) fail(404, 'Provider not found');
      if (!['pending', 'approved', 'flagged'].includes(body.status)) fail(400, 'status must be pending, approved, or flagged');
      pr.verificationStatus = body.status; pr.verified = body.status === 'approved'; pr.verificationPriority = '-'; if (body.note !== undefined) pr.verificationNote = body.note; return done(withAdmin(db, pr));
    }
    if (p === '/admin/requests') {
      let l = db.requests.filter((r) => (!q.get('status') || r.status === q.get('status')) && (!q.get('category') || r.category === q.get('category')));
      const s = (q.get('search') || '').toLowerCase(); if (s) l = l.filter((r) => (r.description + r.address + r._id).toLowerCase().includes(s));
      return l.map((r) => ({ ...pubReq(db, r, 'customer'), providerId: { _id: r.providerId, businessName: db.providers.find((x) => x._id === r.providerId).businessName } }));
    }
    if (p === '/admin/commission') {
      const l = db.requests.filter((r) => r.status === 'completed' && r.finalPaid);
      return { grossVolume: l.reduce((s, r) => s + r.price, 0), platformRevenue: l.reduce((s, r) => s + r.commissionAmount, 0), providerSettlements: l.reduce((s, r) => s + r.providerSettlement, 0),
        depositsHeld: db.requests.filter((r) => r.escrowStatus === 'held').reduce((s, r) => s + r.depositAmount, 0),
        ledger: l.map((r) => { const pr = db.providers.find((x) => x._id === r.providerId); return { id: r._id, provider: pr.businessName, category: pr.category, price: r.price, deposit: r.depositAmount, commission: r.commissionAmount, providerSettlement: r.providerSettlement, gateway: r.paymentGateway, date: r.createdAt }; }) };
    }
    if (p === '/admin/jobs') return { counts: { queued: 0, running: 0, done: 0, failed: 0 }, recent: [] };
  }
  fail(404, `Not found in demo mode: ${m} ${p}`);
}
