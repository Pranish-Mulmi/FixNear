const express = require('express');
const Payment = require('../models/Payment');
const ServiceRequest = require('../models/ServiceRequest');
const { requireAuth, requireRole } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const svc = require('../services/paymentService');

const router = express.Router();

const publicPayment = p => ({
  _id: p._id, requestId: p.requestId, kind: p.kind, amount: p.amount, gateway: p.gateway,
  status: p.status, mode: p.mode, transactionCode: p.transactionCode, createdAt: p.createdAt
});

router.get('/config', (req, res) => res.json(svc.config()));

router.post('/initiate', requireAuth, requireRole('customer'), asyncHandler(async (req, res) => {
  const { requestId, kind, gateway } = req.body || {};
  if (!['deposit', 'final'].includes(kind)) return res.status(400).json({ message: 'kind must be deposit or final' });
  if (!svc.GATEWAYS[gateway]) return res.status(400).json({ message: 'Unknown gateway' });
  const request = await ServiceRequest.findById(requestId);
  if (!request) return res.status(404).json({ message: 'Request not found' });
  if (String(request.customerId) !== String(req.user.id)) return res.status(403).json({ message: 'This is not your request' });

  if (kind === 'deposit') {
    if (request.status !== 'pending' || request.depositPaid) {
      return res.status(400).json({ message: 'Deposit can only be paid once, while the request is pending' });
    }
  } else if (request.status !== 'completed' || !request.depositPaid || request.finalPaid) {
    return res.status(400).json({ message: 'Final payment is only possible for a completed job with a paid deposit that is not yet settled' });
  }

  const amount = svc.amountFor(request, kind);
  if (!(amount > 0)) return res.status(400).json({ message: 'Nothing to pay' });
  const mode = svc.gatewayMode(gateway);
  const payment = await Payment.create({
    requestId: request._id, customerId: req.user.id, kind, amount, gateway, mode
  });

  let redirect = null;
  const returnUrl = `${svc.frontendUrl()}/pay/return?paymentId=${payment._id}`;
  try {
    if (mode === 'live' && gateway === 'khalti') {
      const k = await svc.khalti.initiate({
        amountNpr: amount, paymentId: payment._id, returnUrl, websiteUrl: svc.frontendUrl(),
        orderName: `FixNear ${kind} - ${request.category}`
      });
      payment.gatewayRef = k.pidx;
      payment.raw = k;
      await payment.save();
      redirect = { method: 'GET', url: k.payment_url };
    } else if (mode === 'live' && gateway === 'esewa') {
      payment.gatewayRef = String(payment._id);
      await payment.save();
      redirect = svc.esewa.buildForm({
        amountNpr: amount, transactionUuid: payment.gatewayRef,
        successUrl: returnUrl, failureUrl: `${returnUrl}&failed=1`
      });
    }
  } catch (err) {
    await svc.failPayment(payment._id, { raw: { error: err.message } });
    return res.status(502).json({ message: 'Payment gateway is unavailable, please try again.' });
  }
  res.status(201).json({ paymentId: payment._id, amount, gateway, mode, redirect });
}));

async function loadOwned(req, res) {
  const payment = await Payment.findById(req.params.id);
  if (!payment) { res.status(404).json({ message: 'Payment not found' }); return null; }
  if (String(payment.customerId) !== String(req.user.id)) { res.status(403).json({ message: 'This is not your payment' }); return null; }
  return payment;
}

async function respond(res, paymentId) {
  const payment = await require('../models/Payment').findById(paymentId);
  const out = await svc.applyCompletion(payment);
  res.json({ payment: publicPayment(payment), request: out.request, bill: out.bill });
}

async function simulate(req, res, payment) {
  if (!svc.simulationAllowed()) return res.status(403).json({ message: 'Simulated payments are disabled on this server' });
  if (payment.mode !== 'simulated') return res.status(400).json({ message: 'This is a live payment; it must be completed at the gateway' });
  if (payment.status === 'failed') return res.status(400).json({ message: 'Payment has failed; start a new one' });
  const out = await svc.completePayment(payment._id, {
    transactionCode: payment.transactionCode || `SIM-${payment._id}`,
    gatewayRef: payment.gatewayRef || `SIM-${payment._id}`
  });
  res.json({ payment: publicPayment(out.payment), request: out.request, bill: out.bill });
}

router.post('/:id/simulate', requireAuth, requireRole('customer'), asyncHandler(async (req, res) => {
  const payment = await loadOwned(req, res); if (!payment) return;
  await simulate(req, res, payment);
}));

router.post('/:id/verify', requireAuth, requireRole('customer'), asyncHandler(async (req, res) => {
  const payment = await loadOwned(req, res); if (!payment) return;
  if (payment.status === 'completed') return respond(res, payment._id); // idempotent
  if (payment.mode === 'simulated') return simulate(req, res, payment);
  const body = req.body || {};

  if (payment.gateway === 'khalti') {
    const pidx = body.pidx || payment.gatewayRef;
    if (!pidx || pidx !== payment.gatewayRef) return res.status(400).json({ message: 'pidx does not match this payment' });
    let result;
    try { result = await svc.khalti.lookup({ pidx, expectedAmountNpr: payment.amount }); }
    catch (err) { return res.status(502).json({ message: 'Could not verify with Khalti, try again shortly.' }); }
    if (result.completed) {
      const out = await svc.completePayment(payment._id, {
        transactionCode: result.data.transaction_id || '', raw: result.data
      });
      return res.json({ payment: publicPayment(out.payment), request: out.request, bill: out.bill });
    }
    if (result.amountMismatch || ['Expired', 'User canceled', 'Refunded'].includes(result.state)) {
      const failed = await svc.failPayment(payment._id, { raw: result.data });
      return res.status(400).json({ message: result.amountMismatch ? 'Paid amount does not match' : `Payment ${result.state}`, payment: publicPayment(failed) });
    }
    return res.status(400).json({ message: `Payment not completed (status: ${result.state})`, payment: publicPayment(payment) });
  }

  if (payment.gateway === 'esewa') {
    if (!body.data) return res.status(400).json({ message: 'eSewa data is required' });
    const v = svc.esewa.verifyData(body.data);
    if (!v.valid) return res.status(400).json({ message: `Invalid eSewa response: ${v.reason}` });
    const d = v.payload;
    const ok = d.status === 'COMPLETE' && d.transaction_uuid === payment.gatewayRef &&
      svc.esewa.parseAmount(d.total_amount) === payment.amount && d.product_code === svc.esewa.productCode();
    if (!ok) {
      const failed = d.status && d.status !== 'COMPLETE' && d.transaction_uuid === payment.gatewayRef
        ? await svc.failPayment(payment._id, { raw: d }) : payment;
      return res.status(400).json({ message: 'eSewa payment could not be confirmed', payment: publicPayment(failed) });
    }
    const out = await svc.completePayment(payment._id, { transactionCode: d.transaction_code || '', raw: d });
    return res.json({ payment: publicPayment(out.payment), request: out.request, bill: out.bill });
  }
  res.status(400).json({ message: 'Unsupported gateway' });
}));

router.get('/mine', requireAuth, requireRole('customer'), asyncHandler(async (req, res) => {
  const filter = { customerId: req.user.id };
  if (req.query.requestId) filter.requestId = req.query.requestId;
  const items = await Payment.find(filter).sort({ createdAt: -1 });
  res.json(items.map(publicPayment));
}));

module.exports = router;
