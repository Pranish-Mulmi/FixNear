const Payment = require('../models/Payment');
const ServiceRequest = require('../models/ServiceRequest');
const Bill = require('../models/Bill');
const Counter = require('../models/Counter');
const User = require('../models/User');
const Provider = require('../models/Provider');
const pricing = require('../config/pricing');
const { enqueue } = require('./jobQueue');
const { notifyUser, notifyProvider } = require('./notify');
const khalti = require('./gateways/khalti');
const esewa = require('./gateways/esewa');

const GATEWAYS = {
  khalti: { label: 'Khalti', live: khalti.isLive },
  esewa: { label: 'eSewa', live: esewa.isLive },
  // No public merchant REST API is available for these — always simulated.
  fonepay: { label: 'Fonepay QR (simulated)', live: () => false },
  googlepay: { label: 'Google Pay QR (simulated)', live: () => false }
};

const gatewayMode = key => (GATEWAYS[key].live() ? 'live' : 'simulated');
const simulationAllowed = () => process.env.ALLOW_SIMULATED_PAYMENTS === 'true';

function config() {
  return {
    simulated: simulationAllowed(),
    gateways: Object.keys(GATEWAYS).map(key => ({ key, label: GATEWAYS[key].label, mode: gatewayMode(key) }))
  };
}

const frontendUrl = () => (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');

/** Server-side amount for a payment kind; never taken from the client. */
function amountFor(request, kind) {
  return kind === 'deposit' ? request.depositAmount : request.finalAmount;
}

// ---- bill -----------------------------------------------------------------
async function nextBillNo() {
  const year = new Date().getFullYear();
  const seq = await Counter.next('bill');
  return `FN-${year}-${String(seq).padStart(6, '0')}`;
}

/** Idempotent: one bill per request (unique index on requestId). */
async function issueBill(request) {
  const existing = await Bill.findOne({ requestId: request._id });
  if (existing) return existing;

  const [customer, provider, payments] = await Promise.all([
    User.findById(request.customerId),
    Provider.findById(request.providerId),
    Payment.find({ requestId: request._id, status: 'completed' })
  ]);
  const price = request.price;
  const commission = pricing.commission(price);
  try {
    return await Bill.create({
      billNo: await nextBillNo(),
      ticketNo: request.ticketNo || '',
      requestId: request._id,
      customerId: request.customerId,
      providerId: request.providerId,
      customer: { name: customer ? customer.name : '', email: customer ? customer.email : '' },
      provider: { businessName: provider ? provider.businessName : '', phone: provider ? provider.phone : '' },
      category: request.category,
      description: request.description,
      address: request.address,
      serviceDate: `${request.scheduledDate} ${request.scheduledTime}`.trim(),
      lineItems: [
        { label: 'Service charge', amount: price },
        { label: 'Deposit paid', amount: request.depositAmount },
        { label: 'Remaining paid', amount: request.finalAmount }
      ],
      subtotal: price,
      depositPaid: request.depositAmount,
      finalPaid: request.finalAmount,
      commission,
      providerNet: price - commission,
      gateways: [...new Set(payments.map(p => p.gateway))]
    });
  } catch (err) {
    if (err && err.code === 11000) return Bill.findOne({ requestId: request._id }); // lost a race
    throw err;
  }
}

// ---- completion (idempotent) -----------------------------------------------
function appointmentRunAt(request) {
  const d = new Date(`${request.scheduledDate}T09:00:00`);
  if (isNaN(d)) return new Date();
  const dayBefore = new Date(d.getTime() - 24 * 3600 * 1000);
  return dayBefore > new Date() ? dayBefore : new Date();
}

/**
 * Applies the effects of a completed payment. Every step is guarded by an
 * atomic conditional update, so calling it repeatedly (idempotent verify,
 * retried callbacks) never double-applies anything.
 */
async function applyCompletion(payment) {
  if (payment.kind === 'deposit') {
    const r = await ServiceRequest.findOneAndUpdate(
      { _id: payment.requestId, depositPaid: false },
      { $set: { depositPaid: true, escrowStatus: 'held', paymentGateway: payment.gateway } },
      { new: true }
    );
    if (r) {
      await notifyUser(r.customerId, 'deposit_paid', 'Deposit received',
        `Your deposit of Rs. ${payment.amount} is held in escrow.`, r._id);
      await notifyProvider(r.providerId, 'deposit_paid', 'Deposit paid — ready to accept',
        `The customer paid the Rs. ${payment.amount} deposit. You can now accept the job.`, r._id);
      await enqueue('appointment-reminder', { requestId: String(r._id) }, { runAt: appointmentRunAt(r) });
    }
  } else {
    const r = await ServiceRequest.findOneAndUpdate(
      { _id: payment.requestId, finalPaid: false, depositPaid: true, status: 'completed' },
      { $set: { finalPaid: true, finalPaidAt: new Date(), escrowStatus: 'released', paymentGateway: payment.gateway } },
      { new: true }
    );
    if (r) {
      const bill = await issueBill(r);
      await ServiceRequest.updateOne({ _id: r._id }, { $set: { billId: bill._id } });
      await notifyUser(r.customerId, 'bill_issued', 'Payment complete — bill issued',
        `Bill ${bill.billNo} is available. You can now review the provider.`, r._id);
      await notifyProvider(r.providerId, 'final_paid', 'Final payment received',
        `Bill ${bill.billNo} issued. Your net for this job is Rs. ${bill.providerNet}.`, r._id);
    }
  }
  // Safety net for a crash between steps: make sure a paid-in-full request has its bill.
  const cur = await ServiceRequest.findById(payment.requestId);
  if (payment.kind === 'final' && cur && cur.finalPaid && !cur.billId) {
    const bill = await issueBill(cur);
    await ServiceRequest.updateOne({ _id: cur._id }, { $set: { billId: bill._id } });
  }
  const request = await ServiceRequest.findById(payment.requestId);
  const bill = request && request.billId ? await Bill.findById(request.billId) : null;
  return { request, bill };
}

/** Marks a payment completed exactly once, then applies effects. */
async function completePayment(paymentId, patch = {}) {
  await Payment.findOneAndUpdate(
    { _id: paymentId, status: { $ne: 'completed' } },
    { $set: { ...patch, status: 'completed' } }
  );
  const payment = await Payment.findById(paymentId);
  const out = await applyCompletion(payment);
  return { payment, ...out };
}

async function failPayment(paymentId, patch = {}) {
  await Payment.findOneAndUpdate({ _id: paymentId, status: 'initiated' }, { $set: { ...patch, status: 'failed' } });
  return Payment.findById(paymentId);
}

module.exports = {
  GATEWAYS, gatewayMode, simulationAllowed, config, frontendUrl, amountFor,
  issueBill, applyCompletion, completePayment, failPayment, khalti, esewa
};
