const ServiceRequest = require('../models/ServiceRequest');
const Bill = require('../models/Bill');

/** Idempotent migration: gives pre-v3.1 requests (oldest first) and their bills a ticketNo. */
async function backfillTickets() {
  const old = await ServiceRequest.find({ ticketNo: null }).sort({ createdAt: 1 });
  for (const r of old) {
    const no = await ServiceRequest.nextTicketNo();
    await ServiceRequest.updateOne({ _id: r._id, ticketNo: null }, { $set: { ticketNo: no } });
  }
  const bills = await Bill.find({ $or: [{ ticketNo: '' }, { ticketNo: null }] });
  for (const b of bills) {
    const r = await ServiceRequest.findById(b.requestId).select('ticketNo');
    if (r && r.ticketNo) await Bill.updateOne({ _id: b._id }, { $set: { ticketNo: r.ticketNo } });
  }
  return old.length;
}
module.exports = { backfillTickets };
