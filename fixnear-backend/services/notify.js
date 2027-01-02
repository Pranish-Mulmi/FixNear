// Thin helpers that turn domain events into queued `notify` jobs.
const { enqueue } = require('./jobQueue');
const Provider = require('../models/Provider');

function notifyUser(userId, type, title, body, requestId) {
  return enqueue('notify', { userId, type, title, body, requestId: requestId || null });
}

async function notifyProvider(providerId, type, title, body, requestId) {
  const p = await Provider.findById(providerId).select('userId');
  if (p) return notifyUser(p.userId, type, title, body, requestId);
}

module.exports = { notifyUser, notifyProvider };
