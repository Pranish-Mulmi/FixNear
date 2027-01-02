const express = require('express');
const Bill = require('../models/Bill');
const { requireAuth } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();
router.use(requireAuth);

const toBill = b => ({
  _id: b._id, billNo: b.billNo, ticketNo: b.ticketNo, requestId: b.requestId, customer: b.customer, provider: b.provider,
  category: b.category, description: b.description, address: b.address, serviceDate: b.serviceDate,
  lineItems: b.lineItems, subtotal: b.subtotal, depositPaid: b.depositPaid, finalPaid: b.finalPaid,
  commission: b.commission, providerNet: b.providerNet, gateways: b.gateways, issuedAt: b.issuedAt
});

function canSee(user, bill) {
  if (user.role === 'admin') return true;
  if (user.role === 'customer') return String(bill.customerId) === String(user.id);
  if (user.role === 'provider') return !!user.providerId && String(bill.providerId) === String(user.providerId);
  return false;
}

async function sendIfAllowed(req, res, bill) {
  if (!bill) return res.status(404).json({ message: 'Bill not found' });
  if (!canSee(req.user, bill)) return res.status(403).json({ message: 'Not your bill' });
  res.json(toBill(bill));
}

router.get('/mine', asyncHandler(async (req, res) => {
  let filter = {};
  if (req.user.role === 'customer') filter = { customerId: req.user.id };
  else if (req.user.role === 'provider') filter = { providerId: req.user.providerId };
  const bills = await Bill.find(filter).sort({ issuedAt: -1 });
  res.json(bills.map(toBill));
}));

router.get('/by-request/:requestId', asyncHandler(async (req, res) =>
  sendIfAllowed(req, res, await Bill.findOne({ requestId: req.params.requestId }))));

router.get('/:id', asyncHandler(async (req, res) =>
  sendIfAllowed(req, res, await Bill.findById(req.params.id))));

module.exports = router;
