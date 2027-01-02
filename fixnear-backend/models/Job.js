const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  type: { type: String, required: true },
  payload: { type: mongoose.Schema.Types.Mixed, default: {} },
  runAt: { type: Date, default: Date.now, index: true },
  status: { type: String, enum: ['queued', 'running', 'done', 'failed'], default: 'queued', index: true },
  attempts: { type: Number, default: 0 },
  maxAttempts: { type: Number, default: 3 },
  lastError: { type: String, default: '' },
  lockedAt: { type: Date, default: null },
  lockedBy: { type: String, default: null } // claim token (guards against double-claim)
}, { timestamps: true });

module.exports = mongoose.model('Job', jobSchema);
