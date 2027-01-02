const mongoose = require('mongoose');

const billSchema = new mongoose.Schema({
  ticketNo: { type: String, default: '' },
  billNo: { type: String, required: true, unique: true },
  requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceRequest', required: true, unique: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: true },
  customer: { name: String, email: String },
  provider: { businessName: String, phone: String },
  category: String,
  description: String,
  address: String,
  serviceDate: String,
  lineItems: [{ _id: false, label: String, amount: Number }],
  subtotal: Number,
  depositPaid: Number,
  finalPaid: Number,
  commission: Number,
  providerNet: Number,
  gateways: [String],
  issuedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Bill', billSchema);
