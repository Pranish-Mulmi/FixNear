// Pricing constants — the single source of truth. Money is integer NPR.
const DEPOSIT_RATE = 0.30;    // paid up-front by the customer
const COMMISSION_RATE = 0.05; // platform fee on the total price

const deposit = price => Math.round(price * DEPOSIT_RATE);
const commission = price => Math.round(price * COMMISSION_RATE);

module.exports = { DEPOSIT_RATE, COMMISSION_RATE, deposit, commission };
