require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');
const Provider = require('./models/Provider');
const ServiceRequest = require('./models/ServiceRequest');
const Payment = require('./models/Payment');
const Bill = require('./models/Bill');
const Notification = require('./models/Notification');
const Review = require('./models/Review');
const Job = require('./models/Job');
const Counter = require('./models/Counter');
const { issueBill } = require('./services/paymentService');

const zlib = require('zlib');

const DEMO_PASSWORD = 'password123';
const DAY = 24 * 3600 * 1000;
const daysAgo = (d, h = 10) => new Date(Date.now() - d * DAY - (10 - h) * 3600 * 1000);

/** Tiny valid PNG (QR-looking, NOT scannable) as a data URL — no external deps. */
function demoQrDataUrl() {
  const N = 25, S = 8, W = N * S;
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const m = Array.from({ length: N }, () => Array.from({ length: N }, () => rnd() > 0.52));
  const finder = (r0, c0) => { for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
    const edge = r === 0 || r === 6 || c === 0 || c === 6, core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
    m[r0 + r][c0 + c] = edge || core; } };
  finder(0, 0); finder(0, N - 7); finder(N - 7, 0);
  const raw = Buffer.alloc((W + 1) * W);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) raw[y * (W + 1) + 1 + x] = m[Math.floor(y / S)][Math.floor(x / S)] ? 0 : 255;
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length);
    const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(W, 4); ihdr[8] = 8; ihdr[9] = 0;
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
  return `data:image/png;base64,${png.toString('base64')}`;
}

const DOCS = [['Citizenship', 'citizenship_front_back.pdf', '1.4 MB'], ['CTEVT License', 'ctevt_hvac_level3.pdf', '2.1 MB'], ['PAN/VAT', 'pan_vat_registration_2081.pdf', '980 KB']];

const demoProviders = [
  { name: 'TechFix Kathmandu', email: 'techfix@example.com', category: 'computer_repair',
    rating: 4.8, reviews: 142, price: 'Rs. 500', priceHr: 800, phone: '98410-22317', ward: 'Baneshwor',
    verificationStatus: 'approved' },
  { name: 'Himal Electricals', email: 'himal@example.com', category: 'electrical',
    rating: 4.6, reviews: 98, price: 'Rs. 400', priceHr: 700, phone: '98511-67402', ward: 'Chabahil',
    verificationStatus: 'approved' },
  { name: 'QuickPipe Plumbing', email: 'quickpipe@example.com', category: 'plumbing',
    rating: 4.7, reviews: 76, price: 'Rs. 350', priceHr: 600, phone: '98022-11094', ward: 'Baneshwor',
    verificationStatus: 'approved' },
  { name: 'MobiCare', email: 'mobicare@example.com', category: 'mobile_repair',
    rating: 4.9, reviews: 210, price: 'Rs. 300', priceHr: 500, phone: '98023-91185', ward: 'Kalanki',
    verificationStatus: 'approved' },
  { name: 'CoolFix AC Services', email: 'coolfix@example.com', category: 'ac_repair',
    rating: 4.5, reviews: 54, price: 'Rs. 800', priceHr: 1000, phone: '98113-44209', ward: 'Patan',
    verificationStatus: 'approved' },
  { name: 'SafeDrive Auto', email: 'safedrive@example.com', category: 'vehicle_repair',
    rating: 4.6, reviews: 61, price: 'Rs. 600', priceHr: 900, phone: '98603-77841', ward: 'Gongabu',
    verificationStatus: 'approved' },
  // Pending / flagged providers so the admin Provider Verification screen
  // has something to review immediately after seeding.
  { name: 'Shrestha Plumbing Works', email: 'shresthaplumbing@example.com', category: 'plumbing',
    rating: 0, reviews: 0, price: 'Rs. 350', priceHr: 600, phone: '98410-22317', ward: 'Baneshwor',
    appliedDays: 3, verificationStatus: 'pending', verificationPriority: 'high',
    verificationNote: '5 yrs experience claimed, no prior platform history. Trade license number does not match OCR confidently — flagged for manual check.' },
  { name: 'Tamang Electro Fix', email: 'tamangelectro@example.com', category: 'electrical',
    rating: 0, reviews: 0, price: 'Rs. 400', priceHr: 700, phone: '98511-67402', ward: 'Chabahil',
    appliedDays: 4, verificationStatus: 'pending', verificationPriority: 'medium',
    verificationNote: 'All three documents present and legible. Awaiting admin sign-off.' },
  { name: 'Adhikari Auto Garage', email: 'adhikariauto@example.com', category: 'vehicle_repair',
    rating: 0, reviews: 0, price: 'Rs. 600', priceHr: 900, phone: '98603-77841', ward: 'Gongabu',
    appliedDays: 8, verificationStatus: 'flagged', verificationPriority: 'high',
    verificationNote: 'Trade license image appears edited (inconsistent font/DPI around the registration number). Flagged for manual review before any decision.' },
  { name: 'Marcus Vance', business: 'Vance HVAC Services', email: 'marcusvance@example.com', category: 'ac_repair',
    rating: 0, reviews: 0, price: 'Rs. 800', priceHr: 1000, phone: '98412-55018', ward: 'Lazimpat', appliedDays: 1,
    verificationStatus: 'pending', verificationPriority: 'high', verificationNote: 'CTEVT level 3 HVAC certificate submitted; awaiting review.' },
  { name: 'Elena Rostova', business: 'Rostova Cleaning Co', email: 'elenarostova@example.com', category: 'cleaning',
    rating: 0, reviews: 0, price: 'Rs. 450', priceHr: 650, phone: '98510-33821', ward: 'Jawalakhel', appliedDays: 2,
    verificationStatus: 'pending', verificationPriority: 'medium', verificationNote: 'Documents legible. Awaiting admin sign-off.' },
  { name: 'Julian Thorne', business: 'Thorne Mobile Repair', email: 'julianthorne@example.com', category: 'mobile_repair',
    rating: 0, reviews: 0, price: 'Rs. 300', priceHr: 500, phone: '98022-76115', ward: 'New Road', appliedDays: 6,
    verificationStatus: 'flagged', verificationPriority: 'high', verificationNote: 'PAN number does not match the registered business name.' }
];

async function run() {
  await connectDB();

  console.log('Clearing existing demo data...');
  await Promise.all([User.deleteMany({}), Provider.deleteMany({}), ServiceRequest.deleteMany({}),
    Payment.deleteMany({}), Bill.deleteMany({}), Notification.deleteMany({}), Review.deleteMany({}),
    Job.deleteMany({}), Counter.deleteMany({})]);

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const createdProviders = [];

  for (const p of demoProviders) {
    const user = await User.create({ name: p.name, email: p.email, passwordHash, role: 'provider' });
    const docStatus = p.verificationStatus === 'approved' ? 'verified' : 'submitted';
    const provider = new Provider({
      userId: user._id,
      businessName: p.business || p.name,
      category: p.category,
      ratingAvg: p.rating,
      reviewCount: p.reviews,
      priceLabel: p.price,
      priceHr: p.priceHr,
      phone: p.phone,
      location: { area: p.ward },
      verificationStatus: p.verificationStatus,
      verificationPriority: p.verificationPriority || '-',
      verificationNote: p.verificationNote || '',
      documents: DOCS.map(([label, fileName, size], i) => ({ label, fileName, size,
        status: p.verificationStatus === 'flagged' && i === 1 ? 'rejected' : docStatus })),
      createdAt: daysAgo(p.appliedDays || 30), updatedAt: daysAgo(p.appliedDays || 30)
    });
    if (p.email === 'quickpipe@example.com') {
      provider.paymentQr = { wallet: 'khalti', accountName: 'QuickPipe Plumbing', image: demoQrDataUrl(), updatedAt: new Date() };
    }
    await provider.save({ timestamps: false });
    user.providerId = provider._id;
    await user.save();
    createdProviders.push(provider);
    console.log(`Seeded provider: ${p.business || p.name} (${p.category}) [${p.verificationStatus}]`);
  }

  const demoCustomer = await User.create({
    name: 'Demo Customer', email: 'customer@example.com', passwordHash, role: 'customer'
  });
  console.log('Seeded demo customer: customer@example.com');

  await User.create({
    name: 'FixNear Admin', email: 'admin@fixnear.com', passwordHash, role: 'admin'
  });
  console.log('Seeded admin account: admin@fixnear.com');

  // Sample requests covering every stage of the booking / payment lifecycle.
  const byEmail = {};
  createdProviders.forEach((p, i) => { byEmail[demoProviders[i].email] = p; });
  const E = e => byEmail[e + '@example.com'];
  const stages = [
    { p: E('techfix'), category: 'computer_repair', issue: 'Laptop fan replacement', price: 3200, stage: 'paid', gateway: 'khalti', ago: 26 },
    { p: E('himal'), category: 'electrical', issue: 'Main circuit breaker repair', price: 2800, stage: 'paid', gateway: 'esewa', ago: 19 },
    { p: E('quickpipe'), category: 'plumbing', issue: 'Bathroom tap replacement', price: 1800, stage: 'paid', gateway: 'fonepay', ago: 12 },
    { p: E('mobicare'), category: 'mobile_repair', issue: 'Battery swap', price: 1500, stage: 'paid', gateway: 'googlepay', ago: 5 },
    { p: E('safedrive'), category: 'vehicle_repair', issue: 'Brake pad replacement', price: 3500, stage: 'declined', gateway: 'khalti', ago: 9 },
    { p: E('techfix'), category: 'computer_repair', issue: 'OS reinstall', price: 1200, stage: 'cancelled_paid', gateway: 'esewa', ago: 7 },
    { p: E('mobicare'), category: 'mobile_repair', issue: 'Cracked screen', price: 1000, stage: 'cancelled', ago: 4 },
    { p: E('quickpipe'), category: 'plumbing', issue: 'Kitchen pipe seal replacement', price: 2400, stage: 'awaiting_final', gateway: 'khalti', ago: 3 },
    { p: E('coolfix'), category: 'ac_repair', issue: 'Compressor capacitor malfunction', price: 4000, stage: 'accepted', gateway: 'khalti', ago: 2 },
    { p: E('himal'), category: 'electrical', issue: 'Socket sparking in bedroom', price: 1600, stage: 'accepted', gateway: 'fonepay', ago: 1 },
    { p: E('safedrive'), category: 'vehicle_repair', issue: 'Engine oil leak', price: 2600, stage: 'pending_paid', gateway: 'esewa', ago: 1 },
    { p: E('mobicare'), category: 'mobile_repair', issue: 'Screen replacement needed', price: 2000, stage: 'awaiting_deposit', ago: 0 }
  ];
  const statusOf = { awaiting_deposit: 'pending', pending_paid: 'pending', accepted: 'accepted', declined: 'declined', cancelled: 'cancelled', cancelled_paid: 'cancelled' };
  const reqs = [];
  for (const st of stages) {
    const created = daysAgo(st.ago, 9);
    const r = new ServiceRequest({
      customerId: demoCustomer._id, providerId: st.p._id, category: st.category,
      description: st.issue, aiCategory: st.category, aiIssue: st.issue, aiUrgency: 'Medium',
      status: statusOf[st.stage] || 'completed',
      scheduledDate: '2026-12-05', scheduledTime: '15:00 - 16:00',
      address: 'Baluwatar Ward 4, House #42, Kathmandu', price: st.price,
      createdAt: created, updatedAt: created
    });
    r.computePricing();
    const depositPaid = !['awaiting_deposit', 'cancelled'].includes(st.stage);
    if (depositPaid) { r.depositPaid = true; r.paymentGateway = st.gateway; }
    r.escrowStatus = { awaiting_deposit: 'awaiting', cancelled: 'cancelled', declined: 'refunded', cancelled_paid: 'refunded', paid: 'released' }[st.stage] || 'held';
    if (['awaiting_final', 'paid'].includes(st.stage)) r.completedAt = daysAgo(Math.max(st.ago - 1, 0), 14);
    if (st.stage === 'paid') { r.finalPaid = true; r.finalPaidAt = daysAgo(Math.max(st.ago - 1, 0), 16); }
    await r.save({ timestamps: false });
    const mk = (kind, amount, when) => new Payment({
      requestId: r._id, customerId: demoCustomer._id, kind, amount, gateway: r.paymentGateway, status: 'completed',
      mode: 'simulated', gatewayRef: `SEED-${kind}-${r._id}`, transactionCode: `SEED-${String(r._id).slice(-6)}`,
      createdAt: when, updatedAt: when
    }).save({ timestamps: false });
    if (depositPaid) await mk('deposit', r.depositAmount, daysAgo(st.ago, 10));
    if (st.stage === 'paid') {
      await mk('final', r.finalAmount, r.finalPaidAt);
      const bill = await issueBill(r);
      await Bill.updateOne({ _id: bill._id }, { $set: { issuedAt: r.finalPaidAt } });
      r.billId = bill._id;
      await r.save({ timestamps: false });
    }
    reqs.push(r);
  }
  console.log(`Seeded ${reqs.length} sample service requests (${reqs[0].ticketNo}..${reqs[reqs.length - 1].ticketNo}) + payments, bills`);

  // One review on the first paid job
  const reviewed = reqs[0];
  await Review.create({ requestId: reviewed._id, customerId: demoCustomer._id, providerId: reviewed.providerId,
    rating: 5, comment: 'Quick and honest — fan replaced the same afternoon.' });
  reviewed.reviewed = true;
  await reviewed.save();

  // Notifications for the demo customer and a few providers
  const provUser = email => User.findOne({ email });
  const notes = [
    [demoCustomer._id, 'completed', 'Job completed — pay the remaining amount', `Please pay the remaining Rs. ${reqs[7].finalAmount} to receive your bill.`, reqs[7]._id, false],
    [demoCustomer._id, 'accepted', 'Request accepted', 'CoolFix AC Services accepted your job.', reqs[8]._id, false],
    [demoCustomer._id, 'bill_issued', 'Payment complete — bill issued', 'Your bill for the laptop repair is ready.', reqs[0]._id, true],
    [(await provUser('quickpipe@example.com'))._id, 'deposit_paid', 'Deposit paid — ready to accept', 'The customer paid the deposit.', reqs[7]._id, true],
    [(await provUser('techfix@example.com'))._id, 'review', 'New review', 'You received a 5-star review.', reqs[0]._id, false]
  ];
  for (const [userId, type, title, body, requestId, read] of notes) {
    await Notification.create({ userId, type, title, body, requestId, read });
  }

  console.log(`\nAll demo accounts use the password: ${DEMO_PASSWORD}`);
  console.log('Customer: customer@example.com');
  console.log('Provider (approved, has jobs): techfix@example.com / himal@example.com / quickpipe@example.com / coolfix@example.com / mobicare@example.com');
  console.log('Provider (pending verification): shresthaplumbing@ / tamangelectro@ / marcusvance@ / elenarostova@example.com');
  console.log('Provider (flagged): adhikariauto@ / julianthorne@example.com (quickpipe has a payment QR)');
  console.log('Admin: admin@fixnear.com');
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
