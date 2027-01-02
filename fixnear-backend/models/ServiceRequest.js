const mongoose = require('mongoose');
const { CATEGORY_KEYS } = require('../config/categories');
const pricing = require('../config/pricing');
const Counter = require('./Counter');

const TICKET_BASE = 2099; // first counter value (1) -> FN-2100
const nextTicketNo = async () => `FN-${TICKET_BASE + await Counter.next('ticket')}`;

const serviceRequestSchema = new mongoose.Schema({
  ticketNo: { type: String, unique: true, sparse: true }, // 'FN-2214', atomic counter from 2100
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: true },

  category: { type: String, enum: CATEGORY_KEYS, required: true },
  description: { type: String, required: true },
  photoUrl: { type: String, default: null },

  // Populated by POST /api/classify before the request is created
  aiCategory: { type: String, enum: CATEGORY_KEYS },
  aiIssue: { type: String },
  aiUrgency: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },

  status: { type: String, enum: ['pending', 'accepted', 'completed', 'declined', 'cancelled'], default: 'pending' },

  scheduledDate: { type: String, default: '' },
  scheduledTime: { type: String, default: '' },
  address: { type: String, required: true },
  notes: { type: String, default: '' },

  // --- Payment / commission ---
  price: { type: Number, default: 0 },
  depositAmount: { type: Number, default: 0 },
  depositPaid: { type: Boolean, default: false },
  finalAmount: { type: Number, default: 0 },      // price - depositAmount
  finalPaid: { type: Boolean, default: false },
  billId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bill', default: null },
  completedAt: { type: Date, default: null },
  finalPaidAt: { type: Date, default: null },
  reviewed: { type: Boolean, default: false },
  paymentGateway: { type: String, enum: ['khalti', 'esewa', 'fonepay', 'googlepay', null], default: null },
  commissionAmount: { type: Number, default: 0 },   // 5% of price, platform's cut
  providerSettlement: { type: Number, default: 0 }, // price - commission - deposit (paid directly at final payment)
  escrowStatus: {
    type: String,
    enum: ['awaiting', 'held', 'released', 'refunded', 'cancelled'],
    default: 'awaiting'
  }
}, { timestamps: true });

serviceRequestSchema.pre('validate', async function () {
  if (this.isNew && !this.ticketNo) this.ticketNo = await nextTicketNo();
});

serviceRequestSchema.methods.computePricing = function () {
  this.commissionAmount = pricing.commission(this.price);
  this.depositAmount = pricing.deposit(this.price);
  this.finalAmount = this.price - this.depositAmount;
  this.providerSettlement = this.price - this.commissionAmount - this.depositAmount;
};

serviceRequestSchema.statics.COMMISSION_RATE = pricing.COMMISSION_RATE;
serviceRequestSchema.statics.DEPOSIT_RATE = pricing.DEPOSIT_RATE;

const ServiceRequest = mongoose.model('ServiceRequest', serviceRequestSchema);
ServiceRequest.nextTicketNo = nextTicketNo;
module.exports = ServiceRequest;
