const express = require('express');
const Notification = require('../models/Notification');
const { requireAuth } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();
router.use(requireAuth);

router.get('/', asyncHandler(async (req, res) => {
  const [items, unread] = await Promise.all([
    Notification.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(50),
    Notification.countDocuments({ userId: req.user.id, read: false })
  ]);
  res.json({ unread, items: items.map(n => ({
    _id: n._id, type: n.type, title: n.title, body: n.body, requestId: n.requestId, read: n.read, createdAt: n.createdAt
  })) });
}));

router.post('/read-all', asyncHandler(async (req, res) => {
  await Notification.updateMany({ userId: req.user.id, read: false }, { $set: { read: true } });
  res.json({ unread: 0 });
}));

router.patch('/:id/read', asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, { $set: { read: true } }, { new: true });
  if (!n) return res.status(404).json({ message: 'Notification not found' });
  res.json({ _id: n._id, read: true });
}));

module.exports = router;
