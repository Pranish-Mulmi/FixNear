const express = require('express');
const ServiceRequest = require('../models/ServiceRequest');
const Provider = require('../models/Provider');
const { requireAuth, requireRole } = require('../middleware/auth');
const { CATEGORY_KEYS } = require('../config/categories');
const Job = require('../models/Job');
const asyncHandler = require('../middleware/asyncHandler');
const Payment = require('../models/Payment');

// Day bucketing uses Nepal time (UTC+05:45) unless APP_TZ_OFFSET_MIN overrides it.
const TZ_MIN = process.env.APP_TZ_OFFSET_MIN !== undefined ? Number(process.env.APP_TZ_OFFSET_MIN) : 345;
const DAY = 24 * 3600 * 1000;
const dayNum = d => Math.floor((new Date(d).getTime() + TZ_MIN * 60000) / DAY); // local day index
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const doneAt = r => r.completedAt || r.updatedAt;
const paidAt = r => r.finalPaidAt || r.updatedAt;
const providerPayout = r => (r.price || 0) - (r.commissionAmount || 0);

/** Deterministic display id from the payment ObjectId (counter bytes), e.g. TXN-90482. */
const txnId = id => `TXN-9${String(parseInt(String(id).slice(-6), 16) % 10000).padStart(4, '0')}`;

const router = express.Router();

// Every route below is admin-only. Mirrors the role-gate pattern already
// proven for provider/customer routes — requireRole('admin') is the actual
// boundary, not whatever the admin frontend happens to show.
router.use(requireAuth, requireRole('admin'));

// GET /api/admin/overview
router.get('/overview', asyncHandler(async (req, res) => {
  const [totalRequests, pendingVerification, activeProviders, completedRequests] = await Promise.all([
    ServiceRequest.countDocuments({}),
    Provider.countDocuments({ verificationStatus: 'pending' }),
    Provider.countDocuments({ verificationStatus: 'approved' }),
    ServiceRequest.find({ status: 'completed', finalPaid: true })
  ]);

  const commissionEarned = completedRequests.reduce((sum, r) => sum + (r.commissionAmount || 0), 0);
  const activeJobs = await ServiceRequest.countDocuments({ status: { $in: ['pending', 'accepted'] } });

  const recent = await ServiceRequest.find({})
    .populate('customerId', 'name')
    .populate('providerId', 'businessName')
    .sort({ createdAt: -1 })
    .limit(6);

  const today = dayNum(Date.now());
  const weekly = [];
  for (let i = 6; i >= 0; i--) weekly.push({ n: today - i, day: WD[(((today - i) + 4) % 7 + 7) % 7], requested: 0, completed: 0 });
  const since = new Date(Date.now() - 8 * DAY);
  const recentDocs = await ServiceRequest.find({ $or: [{ createdAt: { $gte: since } }, { completedAt: { $gte: since } }, { updatedAt: { $gte: since } }] });
  for (const r of recentDocs) {
    const c = weekly.find(w => w.n === dayNum(r.createdAt)); if (c) c.requested++;
    if (r.status === 'completed') { const d = weekly.find(w => w.n === dayNum(doneAt(r))); if (d) d.completed++; }
  }

  res.json({
    weekly: weekly.map(({ day, requested, completed }) => ({ day, requested, completed })),
    totalRequests,
    activeJobs,
    pendingVerification,
    activeProviders,
    commissionEarned,
    recent
  });
}));

// GET /api/admin/providers?status=pending|approved|flagged
router.get('/providers', asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status) {
    if (!['pending', 'approved', 'flagged'].includes(status)) {
      return res.status(400).json({ message: 'status must be pending, approved, or flagged' });
    }
    filter.verificationStatus = status;
  }
  const providers = await Provider.find(filter).populate('userId', 'name email').sort({ createdAt: -1 });
  res.json(providers.map(p => ({ ...p.toJSON(), appliedAt: p.createdAt })));
}));

// PATCH /api/admin/providers/:id/verification   Body: { status, note? }
router.patch('/providers/:id/verification', asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  if (!['pending', 'approved', 'flagged'].includes(status)) {
    return res.status(400).json({ message: 'status must be pending, approved, or flagged' });
  }
  const provider = await Provider.findById(req.params.id);
  if (!provider) return res.status(404).json({ message: 'Provider not found' });

  provider.verificationStatus = status;
  provider.verificationPriority = '-';
  if (note !== undefined) provider.verificationNote = note;
  await provider.save();
  res.json(provider.toJSON());
}));

// GET /api/admin/requests?status=&category=&search=
router.get('/requests', asyncHandler(async (req, res) => {
  const { status, category, search } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (category) {
    if (!CATEGORY_KEYS.includes(category)) return res.status(400).json({ message: 'Unknown category' });
    filter.category = category;
  }

  let query = ServiceRequest.find(filter)
    .populate('customerId', 'name email')
    .populate('providerId', 'businessName category')
    .sort({ createdAt: -1 });

  let requests = await query.exec();

  if (search) {
    const q = search.toLowerCase().replace(/^#/, '');
    requests = requests.filter(r => {
      const hay = [
        String(r._id),
        r.ticketNo || '',
        r.customerId?.name || '',
        r.providerId?.businessName || '',
        r.address || ''
      ].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  res.json(requests);
}));

// GET /api/admin/commission — aggregates + fee ledger for completed jobs
router.get('/commission', asyncHandler(async (req, res) => {
  const completed = await ServiceRequest.find({ status: 'completed', finalPaid: true })
    .populate('providerId', 'businessName category')
    .sort({ updatedAt: -1 });

  const grossVolume = completed.reduce((s, r) => s + (r.price || 0), 0);
  const platformRevenue = completed.reduce((s, r) => s + (r.commissionAmount || 0), 0);
  const providerSettlements = completed.reduce((s, r) => s + (r.providerSettlement || 0), 0);

  const depositsHeldAgg = await ServiceRequest.find({ escrowStatus: 'held' });
  const depositsHeld = depositsHeldAgg.reduce((s, r) => s + (r.depositAmount || 0), 0);

  const today = dayNum(Date.now());
  const weekly = [1, 2, 3, 4].map(i => ({ label: `Week ${i}`, commission: 0, payouts: 0 }));
  for (const r of completed) {
    const ago = today - dayNum(paidAt(r));
    if (ago < 0 || ago > 27) continue;
    const w = weekly[3 - Math.floor(ago / 7)];
    w.commission += r.commissionAmount || 0; w.payouts += providerPayout(r);
  }

  res.json({
    weekly,
    grossVolume,
    platformRevenue,
    providerSettlements,
    depositsHeld,
    ledger: completed.map(r => ({
      id: r._id,
      provider: r.providerId?.businessName || 'Unknown',
      category: r.providerId?.category || r.category,
      price: r.price,
      deposit: r.depositAmount,
      commission: r.commissionAmount,
      providerSettlement: r.providerSettlement,
      gateway: r.paymentGateway,
      date: r.updatedAt
    }))
  });
}));

// GET /api/admin/payments?status=held|released|refunded&search=
router.get('/payments', asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const wanted = status ? String(status).toLowerCase() : null;
  if (wanted && !['held', 'released', 'refunded'].includes(wanted)) {
    return res.status(400).json({ message: 'status must be held, released, or refunded' });
  }
  const [payments, requests, held, paid] = await Promise.all([
    Payment.find({ status: 'completed' }).populate('customerId', 'name').sort({ createdAt: -1 }),
    ServiceRequest.find({}).select('ticketNo escrowStatus providerId'),
    ServiceRequest.find({ escrowStatus: 'held' }),
    ServiceRequest.find({ status: 'completed', finalPaid: true })
  ]);
  const byId = new Map(requests.map(r => [String(r._id), r]));
  let items = payments.map(p => {
    const r = byId.get(String(p.requestId));
    const escrow = r ? r.escrowStatus : 'released';
    const label = p.kind === 'final' ? 'Released'
      : escrow === 'held' ? 'Held' : escrow === 'refunded' ? 'Refunded' : 'Released';
    return {
      id: txnId(p._id), ticketNo: r ? r.ticketNo : '', customer: p.customerId ? p.customerId.name : 'Unknown',
      amount: p.amount, kind: p.kind, gateway: p.gateway, status: label, date: p.updatedAt || p.createdAt
    };
  });
  if (wanted) items = items.filter(i => i.status.toLowerCase() === wanted);
  if (search) {
    const q = String(search).toLowerCase().replace(/^#/, '');
    items = items.filter(i => [i.id, i.ticketNo, i.customer, i.gateway].join(' ').toLowerCase().includes(q));
  }
  res.json({
    summary: {
      depositsHeld: held.reduce((s, r) => s + (r.depositAmount || 0), 0),
      commissionEarned: paid.reduce((s, r) => s + (r.commissionAmount || 0), 0),
      providerPayouts: paid.reduce((s, r) => s + providerPayout(r), 0)
    },
    items
  });
}));

// GET /api/admin/jobs — job queue health
router.get('/jobs', asyncHandler(async (req, res) => {
  const [queued, running, done, failed, recent] = await Promise.all([
    Job.countDocuments({ status: 'queued' }), Job.countDocuments({ status: 'running' }),
    Job.countDocuments({ status: 'done' }), Job.countDocuments({ status: 'failed' }),
    Job.find({}).sort({ createdAt: -1 }).limit(20)
  ]);
  res.json({ counts: { queued, running, done, failed }, recent });
}));

module.exports = router;
