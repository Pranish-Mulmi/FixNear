const express = require('express');
const Review = require('../models/Review');
const ServiceRequest = require('../models/ServiceRequest');
const Provider = require('../models/Provider');
const { requireAuth, requireRole } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const { notifyProvider } = require('../services/notify');

const router = express.Router();

router.post('/', requireAuth, requireRole('customer'), asyncHandler(async (req, res) => {
  const { requestId, rating, comment } = req.body || {};
  const r = Number(rating);
  if (!Number.isInteger(r) || r < 1 || r > 5) return res.status(400).json({ message: 'rating must be an integer from 1 to 5' });
  const request = await ServiceRequest.findById(requestId);
  if (!request) return res.status(404).json({ message: 'Request not found' });
  if (String(request.customerId) !== String(req.user.id)) return res.status(403).json({ message: 'This is not your request' });
  if (request.status !== 'completed' || !request.finalPaid) {
    return res.status(400).json({ message: 'You can review a job only after it is completed and fully paid' });
  }
  if (request.reviewed || await Review.findOne({ requestId: request._id })) {
    return res.status(409).json({ message: 'You already reviewed this job' });
  }
  let review;
  try {
    review = await Review.create({
      requestId: request._id, customerId: req.user.id, providerId: request.providerId,
      rating: r, comment: (comment || '').toString().slice(0, 1000)
    });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'You already reviewed this job' });
    throw err;
  }
  // running average: new = (avg * n + rating) / (n + 1)
  const p = await Provider.findById(request.providerId);
  if (p) {
    const n = p.reviewCount || 0;
    p.ratingAvg = Math.round(((p.ratingAvg * n + r) / (n + 1)) * 100) / 100;
    p.reviewCount = n + 1;
    await p.save();
  }
  await ServiceRequest.updateOne({ _id: request._id }, { $set: { reviewed: true } });
  await notifyProvider(request.providerId, 'review', 'New review', `You received a ${r}-star review.`, request._id);
  res.status(201).json(review);
}));

router.get('/', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.providerId) filter.providerId = req.query.providerId;
  const reviews = await Review.find(filter).populate('customerId', 'name').sort({ createdAt: -1 }).limit(100);
  res.json(reviews.map(x => ({
    rating: x.rating, comment: x.comment, customerName: x.customerId ? x.customerId.name : 'Customer', createdAt: x.createdAt
  })));
}));

module.exports = router;
