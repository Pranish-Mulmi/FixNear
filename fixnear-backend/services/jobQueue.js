// Week 4-5 stand-in for the job queue: notifications are written straight to MongoDB.
// Week 6 replaces this file with the persisted background job queue (retries, reminders, auto-expiry).
const Notification = require('../models/Notification');

async function enqueue(type, payload = {}) {
  if (type === 'notify' && payload.userId) {
    await Notification.create({ userId: payload.userId, type: payload.type || 'info', title: payload.title || 'FixNear', body: payload.body || '', requestId: payload.requestId || null });
  }
  return null; // reminders / expiry jobs do not exist yet
}
async function runDueJobs() { return 0; }
function startWorker() {}
function stopWorker() {}
module.exports = { enqueue, startWorker, stopWorker, runDueJobs, handlers: {}, STALE_LOCK_MS: 0 };
