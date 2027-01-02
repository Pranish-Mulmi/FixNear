const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceRequest', required: true, index: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  kind: { type: String, enum: ['deposit', 'final'], required: true },
  amount: { type: Number, required: true }, // integer NPR
  gateway: { type: String, enum: ['khalti', 'esewa', 'fonepay', 'googlepay'], required: true },
  status: { type: String, enum: ['initiated', 'completed', 'failed'], default: 'initiated' },
  mode: { type: String, enum: ['live', 'simulated'], required: true },
  gatewayRef: { type: String, default: '' },      // Khalti pidx / eSewa transaction_uuid
  transactionCode: { type: String, default: '' }, // gateway's receipt / transaction id
  raw: { type: mongoose.Schema.Types.Mixed, default: null } // last gateway response (audit)
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);
