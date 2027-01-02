const express = require('express');
const Provider = require('../models/Provider');
const { requireAuth, requireRole } = require('../middleware/auth');
const { CATEGORY_KEYS } = require('../config/categories');
const ServiceRequest = require('../models/ServiceRequest');
const asyncHandler = require('../middleware/asyncHandler');
const pricing = require('../config/pricing');

const PUBLIC = '-documents -verificationNote -verificationPriority -userId';

const router = express.Router();

// GET /api/providers?category=plumbing&sort=rating
router.get('/', asyncHandler(async (req, res) => {
  const { category, sort } = req.query;
  const filter = { verificationStatus: 'approved' };
  if (category) {
    if (!CATEGORY_KEYS.includes(category)) return res.status(400).json({ message: 'Unknown category' });
    filter.category = category;
  }
  let query = Provider.find(filter).select(PUBLIC);
  query = sort === 'rating' ? query.sort({ ratingAvg: -1 }) : query.sort({ createdAt: -1 });
  const providers = await query.exec();
  res.json(providers);
}));

// GET /api/providers/me/stats — must be registered before /:id
router.get('/me/stats', requireAuth, requireRole('provider'), asyncHandler(async (req, res) => {
  const providerId = req.user.providerId;
  const [provider, mine] = await Promise.all([
    Provider.findById(providerId),
    ServiceRequest.find({ providerId })
  ]);
  if (!provider) return res.status(404).json({ message: 'Provider not found' });
  const completed = mine.filter(r => r.status === 'completed');
  res.json({
    pending: mine.filter(r => r.status === 'pending').length,
    accepted: mine.filter(r => r.status === 'accepted').length,
    completed: completed.length,
    earnings: completed.filter(r => r.finalPaid).reduce((s, r) => s + r.price - pricing.commission(r.price), 0),
    awaitingFinalPayment: completed.filter(r => !r.finalPaid).length,
    ratingAvg: provider.ratingAvg,
    reviewCount: provider.reviewCount
  });
}));

// ---- payment QR (owner only) — registered before /:id ----
const WALLETS = ['khalti', 'esewa', 'fonepay', 'googlepay'];
const QR_MAX_BYTES = 600 * 1024;
const QR_RE = /^data:image\/(png|jpeg|jpg);base64,([A-Za-z0-9+/]+={0,2})$/;
const ownerOnly = [requireAuth, requireRole('provider')];
const ownQr = async req => Provider.findById(req.user.providerId).select('+paymentQr.image');
const qrOut = p => (p && p.paymentQr && p.paymentQr.wallet
  ? { wallet: p.paymentQr.wallet, accountName: p.paymentQr.accountName, image: p.paymentQr.image, updatedAt: p.paymentQr.updatedAt }
  : null);

router.get('/me/payment-qr', ownerOnly, asyncHandler(async (req, res) => {
  const p = await ownQr(req);
  if (!p) return res.status(404).json({ message: 'Provider not found' });
  res.json({ paymentQr: qrOut(p) });
}));

router.put('/me/payment-qr', ownerOnly, asyncHandler(async (req, res) => {
  const { wallet, image } = req.body || {};
  const accountName = typeof req.body?.accountName === 'string' ? req.body.accountName.trim() : '';
  if (!WALLETS.includes(wallet)) return res.status(400).json({ message: `wallet must be one of ${WALLETS.join(', ')}` });
  if (accountName.length < 2 || accountName.length > 80) return res.status(400).json({ message: 'accountName must be 2-80 characters' });
  const m = typeof image === 'string' ? QR_RE.exec(image) : null;
  if (!m) return res.status(400).json({ message: 'image must be a png or jpeg data URL (data:image/png;base64,...)' });
  if (Buffer.from(m[2], 'base64').length > QR_MAX_BYTES) return res.status(400).json({ message: 'image is too large (max 600 KB)' });
  const r = await Provider.updateOne({ _id: req.user.providerId },
    { $set: { paymentQr: { wallet, accountName, image, updatedAt: new Date() } } });
  if (!r.matchedCount) return res.status(404).json({ message: 'Provider not found' });
  res.json({ paymentQr: qrOut(await ownQr(req)) });
}));

router.delete('/me/payment-qr', ownerOnly, asyncHandler(async (req, res) => {
  await Provider.updateOne({ _id: req.user.providerId }, { $unset: { paymentQr: 1 } });
  res.json({ ok: true });
}));

// GET /api/providers/:id
router.get('/:id', asyncHandler(async (req, res) => {
  const provider = await Provider.findById(req.params.id).select(PUBLIC);
  if (!provider) return res.status(404).json({ message: 'Provider not found' });
  res.json(provider);
}));

// PUT /api/providers/:id — a provider editing their own listing only
router.put('/:id', requireAuth, requireRole('provider'), asyncHandler(async (req, res) => {
  if (String(req.user.providerId) !== req.params.id) {
    return res.status(403).json({ message: "You can only edit your own provider profile" });
  }
  const { businessName, bio, services, priceLabel, phone, priceHr } = req.body;
  const update = {};
  if (businessName !== undefined) update.businessName = businessName;
  if (bio !== undefined) update.bio = bio;
  if (services !== undefined) update.services = services;
  if (priceLabel !== undefined) update.priceLabel = priceLabel;
  if (phone !== undefined) update.phone = String(phone);
  if (priceHr !== undefined) {
    const n = Number(priceHr);
    if (!Number.isFinite(n) || n < 0) return res.status(400).json({ message: 'priceHr must be a non-negative number' });
    update.priceHr = Math.round(n);
  }

  // (separate read: FerretDB can't apply a projection inside findAndModify)
  await Provider.updateOne({ _id: req.params.id }, { $set: update }, { runValidators: true });
  const provider = await Provider.findById(req.params.id).select(PUBLIC);
  if (!provider) return res.status(404).json({ message: 'Provider not found' });
  res.json(provider);
}));

module.exports = router;
