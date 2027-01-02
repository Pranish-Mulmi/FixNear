const express = require('express');
const ServiceRequest = require('../models/ServiceRequest');
const Provider = require('../models/Provider');
const { requireAuth, requireRole } = require('../middleware/auth');
const { CATEGORY_KEYS } = require('../config/categories');
const asyncHandler = require('../middleware/asyncHandler');
const { enqueue } = require('../services/jobQueue');
const { notifyUser, notifyProvider } = require('../services/notify');

const PROVIDER_FIELDS = 'businessName category ratingAvg reviewCount phone';

const router = express.Router();

// POST /api/requests — customer only
router.post('/', requireAuth, requireRole('customer'), async (req, res) => {
  try {
    const { providerId, category, description, aiCategory, aiIssue, aiUrgency,
      scheduledDate, scheduledTime, address, notes, photoUrl, price } = req.body;

    if (!providerId) return res.status(400).json({ message: 'providerId is required' });
    if (!description || !description.trim()) return res.status(400).json({ message: 'description is required' });
    if (!address || !address.trim()) return res.status(400).json({ message: 'address is required' });
    if (!CATEGORY_KEYS.includes(category)) return res.status(400).json({ message: 'Unknown category' });

    const provider = await Provider.findById(providerId);
    if (!provider) return res.status(404).json({ message: 'Provider not found' });
    // Enforce the category lock server-side too — a request can't be routed
    // to a provider outside its own category even if the client is tampered with.
    if (provider.verificationStatus !== 'approved') {
      return res.status(400).json({ message: 'This provider is not verified yet' });
    }
    if (provider.category !== category) {
      return res.status(400).json({ message: `${provider.businessName} does not serve the ${category} category` });
    }

    const request = new ServiceRequest({
      customerId: req.user.id,
      providerId,
      category,
      description: description.trim(),
      photoUrl: photoUrl || null,
      aiCategory: aiCategory || category,
      aiIssue: aiIssue || '',
      aiUrgency: aiUrgency || 'Medium',
      scheduledDate: scheduledDate || '',
      scheduledTime: scheduledTime || '',
      address: address.trim(),
      notes: notes || '',
      price: Number(price) > 0 ? Math.round(Number(price)) : (provider.priceHr || 500) * 4 // rough flat estimate
    });
    request.computePricing();
    // The counter is atomic, but retry on a duplicate ticketNo anyway (belt and braces on
    // Mongo-compatible servers with weaker findAndModify guarantees).
    for (let attempt = 0; ; attempt++) {
      try { await request.save(); break; } catch (e) {
        if (!(e && e.code === 11000) || attempt >= 4) throw e;
        request.ticketNo = await ServiceRequest.nextTicketNo();
      }
    }

    // If the deposit is not paid within the hold window the booking is auto-cancelled.
    const holdMin = Number(process.env.DEPOSIT_HOLD_MINUTES) || 30;
    await enqueue('expire-unpaid-deposit', { requestId: String(request._id) },
      { runAt: new Date(Date.now() + holdMin * 60 * 1000) });

    res.status(201).json(request);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not create request' });
  }
});

// GET /api/requests/mine — customer only
router.get('/mine', requireAuth, requireRole('customer'), async (req, res) => {
  const requests = await ServiceRequest.find({ customerId: req.user.id })
    .populate('providerId', PROVIDER_FIELDS)
    .sort({ createdAt: -1 });
  res.json(requests);
});

// GET /api/requests/incoming — provider only, scoped to their own providerId
router.get('/incoming', requireAuth, requireRole('provider'), async (req, res) => {
  if (!req.user.providerId) return res.status(403).json({ message: 'No provider profile linked to this account' });
  const requests = await ServiceRequest.find({ providerId: req.user.providerId })
    .populate('customerId', 'name email')
    .sort({ createdAt: -1 });
  res.json(requests);
});

// GET /api/requests/:id — customer owner, provider owner, or admin
router.get('/:id', requireAuth, asyncHandler(async (req, res) => {
  const request = await ServiceRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: 'Request not found' });
  const u = req.user;
  const allowed = u.role === 'admin'
    || (u.role === 'customer' && String(request.customerId) === String(u.id))
    || (u.role === 'provider' && u.providerId && String(request.providerId) === String(u.providerId));
  if (!allowed) return res.status(403).json({ message: 'Not permitted' });
  await request.populate([
    { path: 'customerId', select: 'name email' },
    { path: 'providerId', select: PROVIDER_FIELDS }
  ]);
  res.json(request);
}));

// GET /api/requests/:id/payment-qr — the booking's customer only; the provider's QR to scan
router.get('/:id/payment-qr', requireAuth, asyncHandler(async (req, res) => {
  const request = await ServiceRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: 'Request not found' });
  if (req.user.role !== 'customer' || String(request.customerId) !== String(req.user.id)) {
    return res.status(403).json({ message: 'Not permitted' });
  }
  const provider = await Provider.findById(request.providerId).select('+paymentQr.image');
  const qr = provider && provider.paymentQr;
  if (!qr || !qr.wallet || !qr.image) return res.status(404).json({ message: 'This provider has not uploaded a payment QR' });
  res.json({ wallet: qr.wallet, accountName: qr.accountName, image: qr.image });
}));

// Old deposit stub — replaced by /api/payments/*
router.patch('/:id/pay', (req, res) =>
  res.status(410).json({ message: 'Removed: use POST /api/payments/initiate and /api/payments/:id/verify' }));

// PATCH /api/requests/:id/status
router.patch('/:id/status', requireAuth, asyncHandler(async (req, res) => {
  const { status } = req.body || {};
  const request = await ServiceRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: 'Request not found' });

  if (req.user.role === 'provider') {
    if (String(request.providerId) !== String(req.user.providerId)) {
      return res.status(403).json({ message: 'This request was not sent to you' });
    }
    const allowed = { pending: ['accepted', 'declined'], accepted: ['completed'] };
    if (!allowed[request.status] || !allowed[request.status].includes(status)) {
      return res.status(400).json({ message: `Cannot move from ${request.status} to ${status}` });
    }
    if (status === 'accepted' && !request.depositPaid) {
      return res.status(400).json({ message: 'The customer has not paid the deposit yet' });
    }
  } else if (req.user.role === 'customer') {
    if (String(request.customerId) !== String(req.user.id)) {
      return res.status(403).json({ message: 'This is not your request' });
    }
    if (status !== 'cancelled' || request.status !== 'pending') {
      return res.status(400).json({ message: 'Customers may only cancel a pending request' });
    }
  } else {
    return res.status(403).json({ message: 'Not permitted' });
  }

  const from = request.status;
  request.status = status;
  // Decline/cancel refunds a paid deposit (escrow state only — no gateway refund API is called).
  if (status === 'declined' || status === 'cancelled') {
    request.escrowStatus = request.depositPaid ? 'refunded' : 'cancelled';
  }
  // Atomic on the previous status so two racing requests can't both transition.
  const saved = await ServiceRequest.findOneAndUpdate(
    { _id: request._id, status: from },
    { $set: { status, escrowStatus: request.escrowStatus, ...(status === 'completed' ? { completedAt: new Date() } : {}) } }, { new: true });
  if (!saved) return res.status(409).json({ message: 'Request changed, please reload' });

  if (status === 'accepted') await notifyUser(saved.customerId, 'accepted', 'Request accepted', 'Your provider accepted the job.', saved._id);
  if (status === 'declined') await notifyUser(saved.customerId, 'declined', 'Request declined',
    saved.depositPaid ? 'Your provider declined. Your deposit is refunded.' : 'Your provider declined the request.', saved._id);
  if (status === 'cancelled') await notifyProvider(saved.providerId, 'cancelled', 'Request cancelled', 'The customer cancelled a pending request.', saved._id);
  if (status === 'completed') await notifyUser(saved.customerId, 'completed', 'Job completed — pay the remaining amount',
    `Please pay the remaining Rs. ${saved.finalAmount} to receive your bill.`, saved._id);

  res.json(saved);
}));

module.exports = router;
