const mongoose = require('mongoose');
const { CATEGORY_KEYS } = require('../config/categories');

const documentSchema = new mongoose.Schema({
  label: { type: String, required: true },
  fileName: { type: String, default: '' },
  size: { type: String, default: '' },
  status: { type: String, enum: ['missing', 'submitted', 'verified', 'rejected'], default: 'missing' }
}, { _id: false });

const providerSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  businessName: { type: String, required: true, trim: true },
  bio: { type: String, default: '' },
  // A provider serves exactly one category — this is what keeps a plumbing
  // request from ever being routed to a computer repair provider.
  category: { type: String, enum: CATEGORY_KEYS, required: true },
  services: [{
    name: String,
    priceMin: Number,
    priceMax: Number
  }],
  priceLabel: { type: String, default: 'Contact for quote' },
  priceHr: { type: Number, default: 500 }, // flat hourly rate (NPR) used for booking estimates
  ratingAvg: { type: Number, default: 4.5 },
  reviewCount: { type: Number, default: 0 },
  phone: { type: String, default: '' },
  location: { area: String, lat: Number, lng: Number },

  // --- Admin verification workflow ---
  verified: { type: Boolean, default: false }, // kept for backward compatibility; derived from verificationStatus === 'approved'
  verificationStatus: { type: String, enum: ['pending', 'approved', 'flagged'], default: 'pending' },
  verificationPriority: { type: String, enum: ['low', 'medium', 'high', '-'], default: 'medium' },
  verificationNote: { type: String, default: '' },
  documents: { type: [documentSchema], default: () => ([
    { label: 'Citizenship', status: 'missing' },
    { label: 'CTEVT License', status: 'missing' },
    { label: 'PAN/VAT', status: 'missing' }
  ]) },

  // QR the customer scans to pay this provider. The image NEVER leaves the API except
  // to the owner (select:false + stripped in toJSON) and to the booking's customer.
  paymentQr: {
    wallet: { type: String, enum: ['khalti', 'esewa', 'fonepay', 'googlepay'] },
    accountName: { type: String },
    image: { type: String, select: false },
    updatedAt: { type: Date }
  }
}, {
  timestamps: true,
  toJSON: {
    transform(doc, ret) {
      const qr = ret.paymentQr;
      ret.hasPaymentQr = !!(qr && qr.wallet);
      ret.paymentQrWallet = qr && qr.wallet ? qr.wallet : null;
      delete ret.paymentQr;
      return ret;
    }
  }
});

providerSchema.pre('save', function (next) {
  this.verified = this.verificationStatus === 'approved';
  next();
});

module.exports = mongoose.model('Provider', providerSchema);
